module RhombusCore
  # Form builder for the admin backend. Admin views keep calling simple_form_for;
  # RhombusCore::AdminHelper swaps in this builder and the Bootstrap 5 wrappers
  # from config/initializers/simple_form_admin.rb. Host apps' own simple_form
  # config (their Bootstrap 3 customer portals) is left alone.
  class AdminFormBuilder < SimpleForm::FormBuilder
    MAPPINGS = {
      horizontal: {
        boolean: :admin_horizontal_boolean,
        check_boxes: :admin_horizontal_collection,
        radio_buttons: :admin_horizontal_collection,
        file: :admin_horizontal_file,
        select: :admin_horizontal_select,
        grouped_select: :admin_horizontal_select,
        country: :admin_horizontal_select,
        time_zone: :admin_horizontal_select,
        range: :admin_horizontal_range,
        date: :admin_horizontal_multi_select,
        datetime: :admin_horizontal_multi_select,
        time: :admin_horizontal_multi_select
      },
      vertical: {
        boolean: :admin_vertical_boolean,
        check_boxes: :admin_vertical_collection,
        radio_buttons: :admin_vertical_collection,
        file: :admin_vertical_file,
        select: :admin_vertical_select,
        grouped_select: :admin_vertical_select,
        country: :admin_vertical_select,
        time_zone: :admin_vertical_select,
        range: :admin_vertical_range,
        date: :admin_vertical_multi_select,
        datetime: :admin_vertical_multi_select,
        time: :admin_vertical_multi_select
      },
      inline: {
        boolean: :admin_inline_boolean,
        select: :admin_inline_select,
        grouped_select: :admin_inline_select,
        country: :admin_inline_select,
        time_zone: :admin_inline_select
      }
    }.freeze

    # Bootstrap 3 wrapper names still passed explicitly in some views.
    # nil = drop the option so the form's layout and type mappings apply.
    LEGACY_WRAPPERS = {
      horizontal_form: nil,
      horizontal_file_input: nil,
      horizontal_boolean: nil,
      horizontal_radio_and_checkboxes: nil,
      vertical_form: :admin_vertical,
      vertical_file_input: :admin_vertical_file,
      vertical_boolean: :admin_vertical_boolean,
      vertical_radio_and_checkboxes: :admin_vertical_collection,
      inline_form: :admin_inline
    }.freeze

    def self.layout_options(layout)
      { wrapper: :"admin_#{layout}", wrapper_mappings: MAPPINGS.fetch(layout) }
    end

    def input(attribute_name, options = {}, &block)
      options = options.dup
      # Bootstrap 5 puts the check box before its label, not inside it.
      options[:boolean_style] ||= :inline

      wrapper = options[:wrapper]
      if (wrapper.is_a?(Symbol) || wrapper.is_a?(String)) && LEGACY_WRAPPERS.key?(wrapper.to_sym)
        replacement = LEGACY_WRAPPERS[wrapper.to_sym]
        replacement ? options[:wrapper] = replacement : options.delete(:wrapper)
      end

      super(attribute_name, options, &block)
    end
  end
end
