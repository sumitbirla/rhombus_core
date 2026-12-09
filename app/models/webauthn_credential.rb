require "digest"

class WebauthnCredential < ActiveRecord::Base
  include Exportable

  self.table_name = "core_webauthn_credentials"
  belongs_to :user
  has_one :authenticator_type, foreign_key: :aaguid, primary_key: :aaguid

  # COSE (RFC 9053) labels for the parts of a public key worth showing.
  COSE_KEY_TYPES = { 1 => "OKP", 2 => "EC2", 3 => "RSA" }.freeze
  COSE_ALGORITHMS = {
    -7 => "ES256", -35 => "ES384", -36 => "ES512", -8 => "EdDSA",
    -257 => "RS256", -258 => "RS384", -259 => "RS512",
    -37 => "PS256", -38 => "PS384", -39 => "PS512"
  }.freeze
  COSE_CURVES = { 1 => "P-256", 2 => "P-384", 3 => "P-521", 6 => "Ed25519", 7 => "Ed448" }.freeze

  # The public key as a short label, such as "ES256 · EC2 · P-256", or nil if it won't decode.
  def public_key_summary
    key = CBOR.decode(public_key_cbor)
    return nil unless key.is_a?(Hash)

    kty = key[1]
    parts = [
      COSE_ALGORITHMS.fetch(key[3], key[3] && "alg #{key[3]}"),
      COSE_KEY_TYPES.fetch(kty, kty && "kty #{kty}")
    ]
    if kty == 3
      modulus = key[-1]
      parts << "#{modulus.bytesize * 8}-bit" if modulus.is_a?(String)
    else
      parts << COSE_CURVES.fetch(key[-1], key[-1] && "crv #{key[-1]}")
    end
    parts.compact.join(" · ").presence
  rescue StandardError
    nil
  end

  # A short SHA-256 fingerprint of the stored public key, grouped for reading.
  def public_key_fingerprint
    Digest::SHA256.hexdigest(public_key_cbor.to_s)[0, 32].scan(/.{4}/).join(" ")
  end

  # The decoded extension data, or nil when there is none.
  def extension_data
    return nil if extension_data_cbor.blank?
    CBOR.decode(extension_data_cbor)
  rescue StandardError
    nil
  end

  # PUNDIT
  def self.policy_class
    ApplicationPolicy
  end
end
