const { withProjectBuildGradle } = require('expo/config-plugins');

const MARKER = '// zPrep: route JitPack groups away from Maven Central';
const GROOVY_SNIPPET = `
${MARKER}
allprojects {
  repositories.all { repo ->
    if (repo instanceof org.gradle.api.artifacts.repositories.MavenArtifactRepository) {
      def repoUrl = repo.url.toString()
      if (repoUrl.contains('repo.maven.apache.org') || repoUrl.contains('maven-central.storage-download.googleapis.com')) {
        repo.content {
          excludeGroup 'com.github.Dimezis'
        }
      }
    }
  }
}
`;

module.exports = function withMavenFix(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') return cfg;
    if (!cfg.modResults.contents.includes(MARKER)) {
      cfg.modResults.contents = `${cfg.modResults.contents.trimEnd()}\n${GROOVY_SNIPPET}`;
    }
    return cfg;
  });
};
