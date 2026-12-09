require 'bcrypt'

# The signed-in admin's own account ("My account" in the user menu): their
# details, password and passkeys. Passkeys are added, renamed and removed by
# Admin::AccountPasskeysController.
class Admin::AccountController < Admin::BaseController
  TIME_ZONES = %w[US/Eastern US/Central US/Mountain US/Pacific US/Alaska US/Hawaii].freeze
  # Their standard names, to spot the same zone saved another way.
  ZONE_IDS = { 'US/Eastern' => 'America/New_York', 'US/Central' => 'America/Chicago', 'US/Mountain' => 'America/Denver',
               'US/Pacific' => 'America/Los_Angeles', 'US/Alaska' => 'America/Anchorage', 'US/Hawaii' => 'Pacific/Honolulu' }.freeze
  MIN_PASSWORD = 8

  def show
    load_page
  end

  # Name, email, phone, location and time zone. The email is what they sign in
  # with, so changing it needs their current password.
  def update
    @user = User.find(current_user.id)
    attrs = params.require(:user).permit(:name, :email, :phone, :location, :time_zone)
    %i[name email location].each { |key| attrs[key] = attrs[key].to_s.strip if attrs.key?(key) }
    attrs.delete(:time_zone) unless attrs[:time_zone].blank? || time_zones(@user).include?(attrs[:time_zone])
    email_changed = attrs.key?(:email) && !attrs[:email].casecmp?(@user.email.to_s)
    @user.assign_attributes(attrs)

    if email_changed && !password_ok?(@user, params[:current_password])
      @details_error = params[:current_password].blank? ? 'Enter your current password to change your email.' : 'Your current password is not correct.'
    elsif @user.save
      Rails.cache.delete("user-#{@user.id}")
      flash[:success] = 'Your details are saved.'
      return redirect_to admin_account_path
    else
      @details_error = @user.errors.full_messages.to_sentence
    end
    load_page
    render :show, status: :unprocessable_entity
  end

  def password
    @user = User.find(current_user.id)
    current, fresh, again = params.values_at(:current_password, :password, :password_confirmation).map(&:to_s)
    @password_error =
      if !password_ok?(@user, current) then 'Your current password is not correct.'
      elsif fresh.length < MIN_PASSWORD then "The new password needs at least #{MIN_PASSWORD} characters."
      elsif fresh != again then "The two new passwords don't match."
      elsif fresh == current then 'The new password is the same as the current one.'
      end

    if @password_error
      @user = nil
      load_page
      return render :show, status: :unprocessable_entity
    end

    @user.update_columns(password_digest: BCrypt::Password.create(fresh), updated_at: Time.current)
    Rails.cache.delete("user-#{@user.id}")
    Log.create(user_id: @user.id, loggable_type: 'User', loggable_id: @user.id, event: 'password changed', ip_address: request.remote_ip)
    flash[:success] = 'Your password is changed. Use the new one next time you sign in.'
    redirect_to admin_account_path
  end

  private

  def load_page
    @user ||= User.find(current_user.id)
    @time_zones = time_zones(@user)
    @passkeys = WebauthnCredential.where(user_id: current_user.id).order(created_at: :desc).to_a
    @has_password = @user.password_digest.to_s.length >= 20
    @last_password_change = Log.where(user_id: current_user.id, loggable_type: 'User', event: 'password changed').maximum(:timestamp)
  end

  # The usual US zones, with the person's own value standing in for the one
  # it matches ("Eastern Time (US & Canada)" for US/Eastern), or added.
  def time_zones(user)
    mine = user.time_zone_was.presence || user.time_zone.presence
    return TIME_ZONES unless mine
    same = ActiveSupport::TimeZone[mine]&.tzinfo&.canonical_identifier
    zones = TIME_ZONES.map { |z| same && ZONE_IDS[z] == same ? mine : z }
    zones.include?(mine) ? zones : zones + [mine]
  end

  helper_method :zone_label
  def zone_label(zone)
    zone.sub('US/', '').sub(' (US & Canada)', '').sub(/ Time\z/, '')
  end

  def password_ok?(user, password)
    return false if password.blank? || user.password_digest.to_s.length < 20
    BCrypt::Password.new(user.password_digest) == password
  rescue BCrypt::Errors::InvalidHash
    false
  end
end
