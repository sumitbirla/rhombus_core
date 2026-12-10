module HtmlHelper
  def tick(obj)
    if obj
      str = "&#10004;"
    else
      str = "<span class='light'> - </span>"
    end
    str.html_safe
  end

  def duration(h, val)
    return "0:00" if h.nil? || h[val].nil?
    Time.at(h[val]).utc.strftime("%k:%M:%S")
  end

  def duration_int(h, val)
    return 0 if h.nil? || h[val].nil?
    h[val].to_f
  end

  def time_ago(time, append = '')
    return time_ago_in_words(time).gsub(/about|less than|almost|over/, '').strip << append
  end

  def sortable(column, title = nil)
    title ||= column.titleize
    css_class = column == sort_column ? "current #{sort_direction}" : nil
    direction = column == sort_column && sort_direction == "asc" ? "desc" : "asc"
    link_to title, params.permit!.merge(:sort => column, :direction => direction, :page => nil), {:class => css_class}
  end

  def formatted_phone(number)
    number_to_phone(number)
  end

  def tab_count(name, count, alert = false)
    return name if count == 0
    str = "#{name} (#{number_with_delimiter count})"
    str = "<i class='fa fa-exclamation-circle text-danger'></i> " + str if alert
    str.html_safe
  end

  def link_to_user_or_affiliate(obj, q = nil)
    if obj.user
      return link_to(obj.user.name, admin_system_user_path(obj.user_id, q: q))
    elsif obj.affiliate
      return link_to(obj.affiliate.name, admin_system_affiliate_path(obj.affiliate_id, q: q))
    else
      return "<span class='light'>- system -</span>".html_safe
    end
  end

  def tel_to(phone_number)
    phone_number = number_to_phone(phone_number)
    link_to phone_number, "tel:#{phone_number}"
  end

  # print a table row.  opts include :label, :default
  def obj_property(obj, var_name, opts = {})
    val = obj.send(var_name)
    return "" if val.blank? && opts[:default].nil?

    label = opts[:label] || var_name.to_s.titlecase
    val = yield(val) if block_given?

    # handle special data types
    case val.class.name
    when "Time"
      val = systime(val)
    when "Date"
      val = sysdate(val)
    when "DateTime"
      val = systime(val)
    when "BigDecimal"
      val = number_to_currency(val)
    when "ActsAsTaggableOn::TagList"
      val = tag_list(obj)
    end

    # auto link email, web and phone values
    if var_name == :email
      val = mail_to(val)
    elsif var_name == :phone
      val = link_to("tel:#{val}") { "<i class='fa fa-phone'></i> #{val}".html_safe }
    elsif var_name == :website
      val = "http://#{val}" if !val.start_with?('http')
      val = link_to(val, val)
    end

    str = <<-EOF
    <tr>
			<td class="key">#{label}</td>
			<td>#{val || opts[:default]}</td>
		</tr>  
    EOF

    str.html_safe
  end

  # print a list of tags  (object.tag_list)
  def tag_list(obj)
    str = ""

    obj.tag_list.each do |tag|
      str += "<span class='badge text-bg-info me-1'>#{ERB::Util.h(tag)}</span>"
    end

    str.html_safe
  end

  # A text field plus "Browse Server" (CKFinder) for picking a file path.
  def ckfinder_input(obj, attr_name, options = {})
    obj_name = obj.class.name.underscore
    element_id = "#{obj_name}_#{attr_name}"
    value = obj.send(attr_name)

    preview = ""
    unless (options[:preview] == false) || value.blank?
      preview = tag.img(src: cdn_image_url(value, 200, 120, 0), class: "d-block mb-2")
    end

    field = preview.html_safe +
      tag.div(class: "input-group") do
        text_field_tag("#{obj_name}[#{attr_name}]", value, id: element_id, class: "form-control") +
          button_tag("Browse server", type: "button", class: "btn btn-outline-secondary",
                     data: { file_popup: element_id })
      end
    label = options[:label] || attr_name.to_s.humanize

    # layout: :vertical puts the label above the field, as in admin_layout: :vertical forms.
    if options[:layout] == :vertical
      return tag.div(class: "mb-3 #{element_id} #{options[:class]}") do
        label_tag(element_id, label, class: "form-label") + field
      end
    end

    tag.div(class: "row mb-3 #{element_id}") do
      label_tag(element_id, label, class: "col-sm-3 col-form-label text-sm-end") + tag.div(field, class: "col-sm-9")
    end
  end

  # Rich-text editor (Trix) for obj.attr_name, laid out like the admin's
  # horizontal form rows. Name kept from the CKEditor days; see rich_text_field.
  def ckeditor_input(obj, attr_name, options = {})
    obj_name = obj.class.name.underscore
    element_id = "#{obj_name}_#{attr_name}"

    label = options[:label] || attr_name.to_s.titlecase
    field = rich_text_field("#{obj_name}[#{attr_name}]", element_id, obj.send(attr_name))

    # layout: :vertical puts the label above the editor.
    if options[:layout] == :vertical
      return tag.div(class: "mb-3 #{element_id} #{options[:class]}") do
        label_tag(element_id, label, class: "form-label") + field
      end
    end

    tag.div(class: "row mb-3 #{element_id}") do
      label_tag(element_id, label, class: "col-sm-3 col-form-label text-sm-end") + tag.div(field, class: "col-sm-9")
    end
  end

  # The editor alone, without label or grid.
  def ckeditor_input_field(obj, attr_name, options = {})
    obj_name = obj.class.name.underscore
    rich_text_field("#{obj_name}[#{attr_name}]", "#{obj_name}_#{attr_name}", obj.send(attr_name))
  end

  # Elements and attributes Trix keeps when it loads HTML. Anything else
  # (tables, h2-h6, images, embeds, inline styles) it would drop on save.
  TRIX_SAFE_ELEMENTS = %w[div p br strong b em i del s strike a h1 blockquote pre code ul ol li span].freeze
  TRIX_SAFE_ATTRIBUTES = { "a" => %w[href title] }.freeze

  def trix_safe_html?(html)
    return true if html.blank?
    Nokogiri::HTML::DocumentFragment.parse(html).traverse do |node|
      next unless node.element?
      return false unless TRIX_SAFE_ELEMENTS.include?(node.name)
      allowed = TRIX_SAFE_ATTRIBUTES.fetch(node.name, [])
      return false unless node.attribute_nodes.all? { |a| allowed.include?(a.name) }
    end
    true
  end

  # Trix editor posting HTML as `name`. If the stored HTML has markup Trix
  # can't keep, shows an HTML source box instead, so saving never loses it.
  def rich_text_field(name, id, value)
    value = value.to_s
    if trix_safe_html?(value)
      tag.div(class: "rich-text", data: { controller: "rich-text" }) do
        hidden_field_tag(name, value, id: id) +
          content_tag("trix-editor", "", input: id, class: "trix-content form-control",
                      data: { rich_text_target: "editor" })
      end
    else
      text_area_tag(name, value, id: id, rows: 14, class: "form-control font-monospace small") +
        tag.div(class: "form-text") do
          tag.i(class: "fa-solid fa-code") + " Editing as HTML: this text has formatting the editor " \
            "can't keep (such as tables, sub-headings or images)."
        end
    end
  end

  def cdn_url(path)
    @base_path ||= Cache.setting(Rails.configuration.domain_id, :system, 'Static Files Url')
    @base_path + path
  end

  ROW_ICONS = { edit: "fa-pen", delete: "fa-trash-can" }.freeze

  # An edit or delete link in a table row, drawn as a small icon with the
  # word as its tooltip and accessible name. Takes the same url and
  # html_options as link_to, e.g.
  #   row_icon_link :edit, edit_admin_store_product_path(p)
  #   row_icon_link :delete, {action: "destroy", id: p.id}, method: :delete, data: {confirm: "Delete?"}
  def row_icon_link(kind, url, html_options = {})
    kind = kind.to_sym
    label = kind.to_s.capitalize
    options = html_options.dup
    options[:class] = ["admin-row-icon", "admin-row-#{kind}", options[:class]].compact.join(" ")
    options[:title] ||= label
    options[:aria] = (options[:aria] || {}).merge(label: label)
    link_to(url, options) do
      tag.i(class: "fa-solid #{ROW_ICONS.fetch(kind)}", aria: { hidden: true })
    end
  end
end