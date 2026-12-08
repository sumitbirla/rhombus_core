# as: :datetimepicker -> the browser's own date-and-time field
# (<input type="datetime-local">), which posts YYYY-MM-DDTHH:MM in the
# app's time zone.
class DatetimepickerInput < SimpleForm::Inputs::Base
  def input(wrapper_options)
    options = merge_wrapper_options(input_html_options, wrapper_options)
    options[:class] = [options[:class], "form-control", "datetime-field"].flatten.compact.uniq
    value = object.respond_to?(attribute_name) ? object.public_send(attribute_name) : nil
    options[:value] = value.strftime("%Y-%m-%dT%H:%M") if value.respond_to?(:strftime)
    @builder.datetime_local_field(attribute_name, options)
  end
end
