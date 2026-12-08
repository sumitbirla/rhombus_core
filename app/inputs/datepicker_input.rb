# as: :datepicker -> the browser's own date field (<input type="date">),
# which posts YYYY-MM-DD.
class DatepickerInput < SimpleForm::Inputs::Base
  def input(wrapper_options)
    options = merge_wrapper_options(input_html_options, wrapper_options)
    options[:class] = [options[:class], "form-control", "date-field"].flatten.compact.uniq
    @builder.date_field(attribute_name, options)
  end
end
