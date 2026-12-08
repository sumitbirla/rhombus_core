# as: :tags -> a comma-separated tag list (acts-as-taggable-on), turned into a
# tag picker by public/rhombus_core/admin/js/enhance/select.js.
class TagsInput < SimpleForm::Inputs::Base
  def input(wrapper_options)
    options = merge_wrapper_options(input_html_options, wrapper_options)
    options[:class] = [options[:class], "form-control"].flatten.compact.uniq
    options["data-role"] = "tagsinput"
    options[:value] = object.tag_list.join(",")
    @builder.text_field(attribute_name, options)
  end
end
