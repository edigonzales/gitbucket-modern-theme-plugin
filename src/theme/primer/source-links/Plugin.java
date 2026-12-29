import io.github.gitbucket.solidbase.model.Version;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import scala.Tuple2;
import scala.collection.immutable.Seq;
import scala.jdk.javaapi.CollectionConverters;

// GitBucket looks up the default-package class named Plugin in each JAR.
public final class Plugin extends gitbucket.core.plugin.Plugin {
    public String pluginId() { return "source-links"; }
    public String pluginName() { return "Source links"; }
    public String description() { return "Select and share lines in regular source files."; }

    private static <T> Seq<T> single(T value) {
        return CollectionConverters.asScala(java.util.List.of(value)).toList();
    }

    public Seq<Version> versions() { return single(new Version("1.0.0")); }

    @Override public Seq<Tuple2<String, String>> javaScripts() {
        try (var input = Plugin.class.getResourceAsStream("/source-links.js")) {
            String script = new String(input.readAllBytes(), StandardCharsets.UTF_8);
            return single(new Tuple2<>("/[^/]+/[^/]+/(?:blob|blame)/.+", script));
        } catch (IOException e) {
            throw new IllegalStateException("Could not load source links", e);
        }
    }
}
