module RhombusCore
  # Static front-end files for the admin backend.
  #
  # There is no asset pipeline: the files live in each gem's public/<gem>/admin/
  # and are served from the "Static Files Url" setting at /rhombus/admin/.
  # `rake rhombus_core:admin_assets` copies them there (see lib/tasks).
  #
  # JavaScript is loaded as ES modules through a native <script type="importmap">
  # built from the pins and controllers registered here. Another rhombus gem adds
  # its own from an engine initializer:
  #
  #   RhombusCore::AdminAssets.add_source(root.join("public/rhombus_pbx/admin"))
  #   RhombusCore::AdminAssets.register_controller("dial-pad", "pbx/dial_pad_controller.js")
  module AdminAssets
    # Bump whenever a file under public/*/admin changes, so browsers and the CDN
    # fetch the new copy.
    VERSION = "2026.12.09.12"

    BASE_PATH = "/rhombus/admin".freeze

    # Third-party libraries, pinned to exact versions.
    BOOTSTRAP_CSS = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css".freeze
    BOOTSTRAP_JS = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js".freeze
    FONT_AWESOME_CSS = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css".freeze
    # Maps Font Awesome 4 class names ("fa fa-sign-out", "fa-file-text-o") still used in views.
    FONT_AWESOME_V4_SHIMS = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/v4-shims.min.css".freeze
    STIMULUS = "https://cdn.jsdelivr.net/npm/@hotwired/stimulus@3.2.2/dist/stimulus.js".freeze
    TRIX = "https://cdn.jsdelivr.net/npm/trix@2.1.20/dist/trix.esm.min.js".freeze

    @sources = []
    @pins = {}
    @controllers = {}

    class << self
      attr_reader :sources, :pins, :controllers

      def add_source(dir)
        @sources << Pathname.new(dir) unless @sources.include?(Pathname.new(dir))
      end

      # name: the import specifier; path: relative to BASE_PATH, or an absolute URL.
      def pin(name, path)
        @pins[name] = path
      end

      # identifier: the Stimulus identifier used in data-controller="...".
      def register_controller(identifier, path)
        @controllers[identifier] = path
      end

      # Cache-busting stamp for asset URLs: VERSION, except in development,
      # where it follows the newest file so edits show up on reload.
      def cache_key
        return VERSION unless defined?(Rails) && Rails.env.development?
        newest = @sources.flat_map { |dir| Dir.glob(dir.join("**/*").to_s) }
                         .map { |file| File.mtime(file).to_i }.max
        newest ? newest.to_s : VERSION
      end
    end

    add_source File.expand_path("../../public/rhombus_core/admin", __dir__)

    pin "@hotwired/stimulus", STIMULUS
    pin "admin", "js/admin.js"
    pin "admin/ujs", "js/ujs.js"
    pin "admin/behaviors", "js/behaviors.js"
    pin "admin/lazy", "js/lazy.js"
    pin "admin/enhance/dates", "js/enhance/dates.js"
    pin "admin/enhance/select", "js/enhance/select.js"
    pin "admin/enhance/responsive_tables", "js/enhance/responsive_tables.js"
    pin "admin/enhance/lightbox", "js/enhance/lightbox.js"
    pin "admin/enhance/ckfinder", "js/enhance/ckfinder.js"
    pin "admin/enhance/sortable_tables", "js/enhance/sortable_tables.js"
    pin "admin/enhance/sparklines", "js/enhance/sparklines.js"
    pin "admin/enhance/row_actions", "js/enhance/row_actions.js"
    pin "trix", TRIX

    register_controller "sidebar", "js/controllers/sidebar_controller.js"
    register_controller "theme", "js/controllers/theme_controller.js"
    register_controller "print-dialog", "js/controllers/print_dialog_controller.js"
    register_controller "passkey-login", "js/controllers/passkey_login_controller.js"
    register_controller "passkey-register", "js/controllers/passkey_register_controller.js"
    register_controller "rich-text", "js/controllers/rich_text_controller.js"
    register_controller "sales-chart", "js/controllers/sales_chart_controller.js"
  end
end
