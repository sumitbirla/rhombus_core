/*
 * TEMPORARY: the jQuery-based set-up that used to sit in the admin layout,
 * plus shims so unconverted views keep working with Bootstrap 5. Each block is
 * replaced in phase 2 (plugins) or 3 (views); delete this file with legacy/.
 */

// CKFinder file chooser, called from inline onclick="filePopup('field_id')".
function filePopup(input_field_id) {
  CKFinder.modal({
    chooseFiles: true,
    onInit: function (finder) {
      finder.on('files:choose', function (evt) {
        var file = evt.data.files.first();
        document.getElementById(input_field_id).value = file.getUrl().substring(10);
      });
      finder.on('file:choose:resizedImage', function (evt) {
        document.getElementById(input_field_id).value = evt.data.resizedUrl.substring(10);
      });
    }
  });
}

// Bootstrap 3 data attributes -> Bootstrap 5 (data-toggle="modal" etc.).
(function () {
  function upgrade(root) {
    ['toggle', 'target', 'dismiss', 'placement', 'content', 'parent'].forEach(function (name) {
      root.querySelectorAll('[data-' + name + ']:not([data-bs-' + name + '])').forEach(function (el) {
        var value = el.getAttribute('data-' + name);
        // data-toggle="tab"/"modal"/"dropdown"/"collapse"/"tooltip"/"popover" only.
        if (name === 'toggle' && !/^(tab|pill|modal|dropdown|collapse|tooltip|popover|button)$/.test(value)) return;
        el.setAttribute('data-bs-' + name, value);
      });
    });
  }
  document.addEventListener('DOMContentLoaded', function () { upgrade(document); });
})();

jQuery(function ($) {
  // Bootstrap 3's $(el).modal() with no argument showed the modal; Bootstrap 5's doesn't.
  if ($.fn.modal) {
    var modal = $.fn.modal;
    $.fn.modal = function (config) {
      return modal.call(this, config === undefined ? 'show' : config);
    };
  }

  if ($.fn.footable) $('.footable').footable();

  if ($.fn.datetimepicker) {
    $('.datetime-field').datetimepicker({ formatTime: 'g:i A', format: 'Y-m-d h:i A' });
    $('.date-field').datetimepicker({ format: 'Y-m-d', timepicker: false, mask: true });
  }

  if ($.fn.datepicker) {
    $('.input-group.date').datepicker({ dateFormat: 'yy-mm-dd' });
  }
});
