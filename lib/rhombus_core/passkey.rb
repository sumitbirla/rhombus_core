require 'cbor'
require 'cose'
require 'base64'
require 'openssl'

# WebAuthn checks for passkeys: adding one (registration) and signing in with
# one (assertion). Used by the admin's My account page; ported from
# sip5-website's Passkey service, which the customer portal uses.
#
# Credentials live in core_webauthn_credentials: credential_id is the browser's
# base64url credential id, and the user handle is the bytes of
# core_users.webauthn_user_handle.
#
# Everything here is plain checking; callers load and save records.
module RhombusCore::Passkey
  class Error < StandardError; end

  # Signing algorithms we offer the browser (COSE ids): ES256, EdDSA, RS256.
  ALGORITHMS = [-7, -8, -257].freeze

  module_function

  # The site passkeys belong to (config.webauthn_rpid). On this Mac in
  # development the page is http://localhost, which browsers only allow with
  # "localhost" as the site.
  def rp_id(request)
    return 'localhost' if Rails.env.development? && request.host == 'localhost'
    Rails.configuration.webauthn_rpid
  end

  def new_challenge
    b64url(SecureRandom.random_bytes(32))
  end

  def b64url(bytes)
    Base64.urlsafe_encode64(bytes, padding: false)
  end

  def from_b64url(str)
    s = str.to_s.tr('-_', '+/')
    Base64.strict_decode64(s + '=' * ((4 - s.length % 4) % 4))
  rescue ArgumentError
    raise Error, 'Malformed passkey data'
  end

  # The page that asked must be the site itself (or a subdomain of it), over
  # HTTPS; plain http only for localhost while developing.
  def origin_ok?(origin, rp_id)
    uri = URI.parse(origin.to_s)
    host = uri.host.to_s
    return false unless host == rp_id || host.end_with?(".#{rp_id}")
    uri.scheme == 'https' || (uri.scheme == 'http' && host == 'localhost')
  rescue URI::InvalidURIError
    false
  end

  # Checks a new passkey. Returns what to store; raises Passkey::Error.
  def verify_registration(client_data_json:, attestation_object:, challenge:, rp_id:)
    check_client_data(client_data_json, 'webauthn.create', challenge, rp_id)

    attestation = CBOR.decode(attestation_object) rescue raise(Error, 'Malformed passkey data')
    raise Error, 'Malformed passkey data' unless attestation.is_a?(Hash) && attestation['authData'].is_a?(String)

    auth = parse_auth_data(attestation['authData'].b, rp_id)
    raise Error, 'The passkey did not include its key' unless auth[:credential_id]

    key = COSE::Key.deserialize(auth[:public_key_cbor]) rescue raise(Error, 'Unsupported passkey type')
    raise Error, 'Unsupported passkey type' unless ALGORITHMS.include?(key.alg)
    key.to_pkey # raises if the key can't be used

    auth.merge(credential_id: b64url(auth[:credential_id]))
  end

  # Checks a sign-in. Returns the authenticator's new signature counter;
  # raises Passkey::Error.
  def verify_assertion(client_data_json:, authenticator_data:, signature:, challenge:, rp_id:, public_key_cbor:, stored_sign_count:)
    check_client_data(client_data_json, 'webauthn.get', challenge, rp_id)
    auth = parse_auth_data(authenticator_data.b, rp_id)
    # A passkey stands in for the password, so the device must have checked
    # it's the owner (fingerprint, face, PIN), not just that someone tapped.
    raise Error, 'Your device did not confirm it was you' unless auth[:user_verified]

    key = COSE::Key.deserialize(public_key_cbor)
    signed = authenticator_data.b + OpenSSL::Digest::SHA256.digest(client_data_json)
    digest = key.alg == -8 ? nil : 'SHA256'
    ok = begin
      key.to_pkey.verify(digest, signature, signed)
    rescue OpenSSL::PKey::PKeyError
      false
    end
    raise Error, 'The passkey signature did not match' unless ok

    # Synced passkeys always send 0. A device that counts must count up;
    # going backwards means the key was copied.
    count = auth[:sign_count]
    if count.positive? || stored_sign_count.to_i.positive?
      raise Error, 'This passkey looks like a copy and was refused' unless count > stored_sign_count.to_i
    end
    count
  end

  def check_client_data(json, type, challenge, rp_id)
    data = JSON.parse(json) rescue raise(Error, 'Malformed passkey data')
    raise Error, 'Wrong kind of passkey request' unless data['type'] == type
    raise Error, 'This passkey request expired. Please try again.' unless challenge.present? &&
      ActiveSupport::SecurityUtils.secure_compare(data['challenge'].to_s, challenge.to_s)
    raise Error, 'This passkey belongs to a different website' unless origin_ok?(data['origin'], rp_id)
    data
  end

  def parse_auth_data(bytes, rp_id)
    raise Error, 'Malformed passkey data' if bytes.bytesize < 37
    raise Error, 'This passkey belongs to a different website' unless
      ActiveSupport::SecurityUtils.secure_compare(bytes[0, 32], OpenSSL::Digest::SHA256.digest(rp_id))

    flags = bytes.getbyte(32)
    raise Error, 'Your device did not confirm someone was there' unless flags & 0x01 != 0

    out = {
      user_present: true,
      user_verified: flags & 0x04 != 0,
      extension_data_included: flags & 0x80 != 0,
      sign_count: bytes[33, 4].unpack1('N')
    }
    if flags & 0x40 != 0
      raise Error, 'Malformed passkey data' if bytes.bytesize < 55
      out[:aaguid] = bytes[37, 16].unpack('H8H4H4H4H12').join('-')
      id_len = bytes[53, 2].unpack1('n')
      out[:credential_id] = bytes[55, id_len]
      rest = bytes[(55 + id_len)..].to_s
      objects = []
      CBOR::Unpacker.new.tap { |u| u.feed_each(rest) { |o| objects << o } }
      raise Error, 'Malformed passkey data' if objects.empty?
      out[:public_key_cbor] = objects.first.to_cbor
    end
    out
  end
end
