namespace :rhombus_core do
  desc "Copy the admin backend's static files (public/*/admin in each rhombus gem) to " \
       "<target>/rhombus/admin. TARGET defaults to config.static_files_path, else public/."
  task admin_assets: :environment do
    target_root = ENV["TARGET"].presence ||
                  (Rails.configuration.respond_to?(:static_files_path) && Rails.configuration.static_files_path) ||
                  Rails.public_path.to_s
    target = File.join(target_root, RhombusCore::AdminAssets::BASE_PATH)
    FileUtils.mkdir_p(target)

    RhombusCore::AdminAssets.sources.each do |source|
      next unless source.directory?
      FileUtils.cp_r("#{source}/.", target)
      puts "#{source} -> #{target}"
    end
  end
end
