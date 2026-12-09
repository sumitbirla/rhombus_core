module RhombusCore
  # View helpers for the admin backend only. Added with `helper` in
  # Admin::BaseController; deliberately not under app/helpers, which every host
  # controller (including the Bootstrap 3 customer portals) would pick up.
  module AdminHelper
    # URL of a file under /rhombus/admin on the static files host, cache-busted.
    # RHOMBUS_ADMIN_ASSETS_URL overrides the host, e.g. "/rhombus/admin" to serve
    # them from the app's own public/ while developing against a database whose
    # "Static Files Url" setting points at production.
    def admin_asset_url(path)
      return path if path.start_with?("http://", "https://", "//")
      base = ENV["RHOMBUS_ADMIN_ASSETS_URL"].presence&.chomp("/") ||
             cdn_url(AdminAssets::BASE_PATH)
      "#{base}/#{path}?v=#{AdminAssets.cache_key}"
    end

    # A native import map for the admin's ES modules and Stimulus controllers.
    def admin_importmap_tag
      imports = AdminAssets.pins.transform_values { |path| admin_asset_url(path) }
      AdminAssets.controllers.each do |identifier, path|
        imports["controllers/#{identifier}"] = admin_asset_url(path)
      end
      tag.script({ imports: imports }.to_json.html_safe, type: "importmap")
    end

    # Starts Stimulus with every registered controller.
    def admin_javascript_tag
      tag.script(<<~JS.html_safe, type: "module")
        import { start } from "admin"
        start(#{AdminAssets.controllers.keys.to_json})
      JS
    end

    # One label/value row of a details card (<table class="... admin-details">).
    # A blank value reads "Not set" (or the given placeholder) rather than the row
    # vanishing, so cards keep the same shape from record to record.
    def admin_detail_row(label, value, placeholder: "Not set")
      value = tag.span(placeholder, class: "light") if value.blank? && value != 0 && value != false
      tag.tr(tag.td(label) + tag.td(value))
    end

    # Bootstrap 5 pagination for every will_paginate call in admin views.
    def will_paginate(collection = nil, options = {})
      require 'rhombus_core/admin_pagination_renderer'
      if collection.is_a?(Hash)
        options = collection
        collection = nil
      end
      options = { renderer: AdminPaginationRenderer, previous_label: "&lsaquo;", next_label: "&rsaquo;" }.merge(options)
      super(collection, options)
    end

    # Admin forms use the Bootstrap 5 wrappers. Pass admin_layout: :vertical to
    # stack labels over inputs; a form with class "form-inline" lays out inline.
    def simple_form_for(record, options = {}, &block)
      options = options.dup
      html = (options[:html] || {}).dup
      classes = html[:class].to_s.split

      layout = options.delete(:admin_layout)&.to_sym
      if classes.delete("form-inline")
        layout = :inline
        classes |= %w[row row-cols-lg-auto g-2 align-items-center]
      end
      layout ||= :horizontal

      html[:class] = classes.join(" ") if classes.any?
      options[:html] = html
      options[:builder] ||= AdminFormBuilder
      options = AdminFormBuilder.layout_options(layout).merge(options)

      super(record, options, &block)
    end
  end
end
