require "digest/md5"
require "pundit"

class Admin::BaseController < ActionController::Base
  include Pundit::Authorization
  protect_from_forgery
  layout 'admin/layouts/admin'
  helper RhombusCore::AdminHelper

  before_action :require_login
  before_action :set_page_size
  helper_method :current_domain
  helper_method :current_user
  helper_method :systime
  helper_method :sysdate
  helper_method :systime_short
  helper_method :sort_column, :sort_direction

  rescue_from Pundit::NotAuthorizedError do |e|
    @error = e
    render 'admin/shared/unauthorized'
  end

  rescue_from ActiveRecord::ActiveRecordError do |e|
    @error = e
    render 'admin/shared/database_error'
  end

  private

  def require_login
    # bypass login requrements if digest parameter is passed, works only when params[:id] is present
    if params[:digest] && params[:id]
      unless params[:digest] == Digest::MD5.hexdigest(params[:id].to_s + Cache.setting(Rails.configuration.domain_id, :system, 'Security Token'))
        return render text: "Invalid Url: #{request.url}", status: 403
      end
    else
      # remember me cookie
      if session[:user_id].nil? && !cookies.signed[:user_id].nil?
        session[:user_id] = cookies.signed[:user_id]
      end

      unless logged_in? && current_user.role.has_permission?('Login', 'allow')
        flash[:error] = "You must be logged in as admin to access this page"
        redirect_to admin_login_path(redirect: request.fullpath)
      end
    end
  end

  def logged_in?
    !!current_user
  end

  def current_user
    return nil unless session[:user_id]
    @current_user ||= Cache.user(session[:user_id])
  end

  def current_domain
    Cache.domains.find { |x| x.id == cookies[:domain_id].to_i }
  end

  def sys_time_zone
    @timezone ||= Cache.setting(Rails.configuration.domain_id, :system, 'Time Zone')
  end

  def systime(time)
    time.in_time_zone(sys_time_zone).strftime("%Y-%m-%d &middot; %l:%M %p %Z").html_safe
  end

  def sysdate(time)
    time.in_time_zone(sys_time_zone).strftime("%Y-%m-%d").html_safe
  end

  # A compact timestamp for table cells, in the system time zone:
  #   today          1:12 PM
  #   this year      Nov 20, 1:12 PM
  #   other years    Mar 12, 2025
  # as <time datetime="(UTC ISO 8601)" title="2026-11-20 1:12 PM EST">, so
  # hovering shows the full time and sortable tables sort by the real time.
  # Detail pages keep systime's full form.
  def systime_short(time)
    return "" if time.nil?
    t = time.in_time_zone(sys_time_zone)
    now = Time.current.in_time_zone(sys_time_zone)
    text =
      if t.to_date == now.to_date then t.strftime("%-l:%M %p")
      elsif t.year == now.year then t.strftime("%b %-d, %-l:%M %p")
      else t.strftime("%b %-d, %Y")
      end
    helpers.tag.time(text, datetime: t.utc.iso8601, title: t.strftime("%Y-%m-%d %-l:%M %p %Z"), class: "admin-time")
  end

  # set default pagination parameters
  def set_page_size
    unless params[:per_page].blank?
      cookies[:per_page] = params[:per_page]
      @per_page = params[:per_page]
    else
      @per_page = cookies[:per_page] || 20
    end
  end

  # For form submissions,  set default redirection after submission processed
  def redirect_to_origin(opts = {})
    if params[:ret].present?
      redirect_to params[:ret], opts
    else
      redirect_to opts.merge!(action: :index)
    end
  end
end