# Adding, renaming and removing the signed-in admin's own passkeys (My account).
# Signing in with one is Admin::SessionsController#passkey_login.
class Admin::AccountPasskeysController < Admin::BaseController
  MAX_PASSKEYS = 10

  # Only ES256 for now: the admin sign-in check (SessionsController#passkey_login)
  # verifies EC signatures only. Widen to RhombusCore::Passkey::ALGORITHMS once
  # sign-in uses RhombusCore::Passkey too.
  ALGORITHMS = [-7].freeze

  # Names for common passkey providers, by the AAGUID their passkeys report.
  PROVIDERS = {
    'fbfc3007-154e-4ecc-8c0b-6e020557d7bd' => 'iCloud Keychain',
    'ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4' => 'Google Password Manager',
    'adce0002-35bc-c60a-648b-0b25f1f05503' => 'Chrome on Mac',
    '08987058-cadc-4b81-b6e1-30de50dcbe96' => 'Windows Hello',
    '9ddd1817-af5a-4672-a2b9-3e3dd95000a9' => 'Windows Hello',
    '6028b017-b1d4-4c02-b4b3-afcdafc96bb2' => 'Windows Hello',
    'bada5566-a7aa-401f-bd96-45619a55120d' => '1Password',
    'd548826e-79b4-db40-a3d8-11116f7e8349' => 'Bitwarden',
    '531126d6-e717-415c-9320-3d9aa6981239' => 'Dashlane'
  }.freeze

  # What the browser needs to create a passkey (JSON, fetched by the page).
  def options
    user = User.find(current_user.id)
    if mine.count >= MAX_PASSKEYS
      return render json: { error: "You can have up to #{MAX_PASSKEYS} passkeys. Remove one first." }, status: :unprocessable_entity
    end
    user.update_column(:webauthn_user_handle, SecureRandom.uuid) if user.webauthn_user_handle.blank?

    challenge = RhombusCore::Passkey.new_challenge
    session[:admin_passkey_create] = { 'challenge' => challenge, 'at' => Time.now.to_i }
    response.headers['Cache-Control'] = 'no-store'
    render json: {
      challenge: challenge,
      rp: { id: RhombusCore::Passkey.rp_id(request), name: site_name },
      user: { id: RhombusCore::Passkey.b64url(user.webauthn_user_handle), name: user.email, displayName: user.name },
      pubKeyCredParams: ALGORITHMS.map { |alg| { type: 'public-key', alg: alg } },
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
      excludeCredentials: mine.pluck(:credential_id).map { |id| { type: 'public-key', id: id } },
      attestation: 'none',
      timeout: 120_000
    }
  end

  def create
    stash = session.delete(:admin_passkey_create) || {}
    raise RhombusCore::Passkey::Error, 'This passkey request expired. Please try again.' if stash['at'].to_i < 5.minutes.ago.to_i

    rp_id = RhombusCore::Passkey.rp_id(request)
    found = RhombusCore::Passkey.verify_registration(
      client_data_json: RhombusCore::Passkey.from_b64url(params[:clientDataJSON]),
      attestation_object: RhombusCore::Passkey.from_b64url(params[:attestationObject]),
      challenge: stash['challenge'], rp_id: rp_id
    )
    unless ALGORITHMS.include?(COSE::Key.deserialize(found[:public_key_cbor]).alg)
      raise RhombusCore::Passkey::Error, 'This kind of passkey is not supported here yet.'
    end
    raise RhombusCore::Passkey::Error, 'That passkey is already added.' if WebauthnCredential.exists?(credential_id: found[:credential_id])

    WebauthnCredential.create!(
      user_id: current_user.id, credential_id: found[:credential_id], rp_id: rp_id,
      user_present: found[:user_present], user_verified: found[:user_verified],
      extension_data_included: found[:extension_data_included], aaguid: found[:aaguid],
      sign_count: found[:sign_count], public_key_cbor: found[:public_key_cbor],
      nickname: default_name(found[:aaguid])
    )
    log 'passkey added'
    flash[:success] = 'Passkey added. Next time, choose “Sign in with a passkey”.'
    render json: { ok: true }
  rescue RhombusCore::Passkey::Error => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  def update
    cred = mine.find(params[:id])
    name = params[:nickname].to_s.squish.first(60)
    cred.update!(nickname: name) if name.present?
    flash[:success] = 'Passkey renamed.'
    redirect_to admin_account_path(anchor: 'passkeys')
  end

  def destroy
    cred = mine.find(params[:id])
    user = User.find(current_user.id)
    # Never remove the last way to sign in.
    if user.password_digest.to_s.length < 20 && mine.count == 1
      flash[:error] = "This is your only way to sign in. Add another passkey first."
      return redirect_to admin_account_path(anchor: 'passkeys')
    end
    cred.destroy!
    log 'passkey removed'
    flash[:success] = 'Passkey removed. It no longer signs you in.'
    redirect_to admin_account_path(anchor: 'passkeys')
  end

  private

  def mine
    WebauthnCredential.where(user_id: current_user.id)
  end

  def log(event)
    Log.create(user_id: current_user.id, loggable_type: 'User', loggable_id: current_user.id, event: event, ip_address: request.remote_ip)
  end

  def site_name
    Cache.setting(Rails.configuration.domain_id, :system, 'Website Name').presence || 'Admin'
  end

  def default_name(aaguid)
    PROVIDERS[aaguid.to_s] || begin
      platform = UserAgent.parse(request.user_agent.to_s).platform.to_s
      platform = { 'Macintosh' => 'Mac' }.fetch(platform, platform)
      platform.present? ? "Passkey on #{platform}" : 'Passkey'
    end
  end
end
