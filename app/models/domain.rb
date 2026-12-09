# == Schema Information
#
# Table name: core_domains
#
#  id         :integer          not null, primary key
#  name       :string(255)      not null
#  url        :string(255)      not null
#  default    :boolean          default(FALSE), not null
#  data1      :string(255)
#  data2      :string(255)
#  created_at :datetime         not null
#  updated_at :datetime         not null
#

class Domain < ActiveRecord::Base
  include Exportable

  self.table_name = 'core_domains'
  validates_presence_of :name, :url

  # Exactly one domain is the default: marking one clears the others (in the
  # same transaction), and the default can't simply be switched off, since
  # that would leave none.
  validate :default_not_switched_off, on: :update
  after_save :clear_other_defaults, if: -> { saved_change_to_default? && default? }

  def to_s
    name
  end

  # PUNDIT
  def self.policy_class
    ApplicationPolicy
  end

  private

  def default_not_switched_off
    if will_save_change_to_default? && default_was && !default
      errors.add(:default, "can't be switched off; mark another domain as the default instead")
    end
  end

  def clear_other_defaults
    Domain.where.not(id: id).where(default: true).update_all(default: false, updated_at: Time.current)
  end

end
