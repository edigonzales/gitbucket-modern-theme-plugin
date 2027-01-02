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
    public String description() { return "Share source lines and browse commit, issue and pull request timelines."; }

    private static <T> Seq<T> single(T value) {
        return CollectionConverters.asScala(java.util.List.of(value)).toList();
    }

    public Seq<Version> versions() { return single(new Version("1.0.0")); }

    @Override public Seq<Tuple2<String, String>> javaScripts() {
        return CollectionConverters.asScala(java.util.List.of(
            new Tuple2<>("/.*", script("code-block.js") + "\n" + script("tables.js") + "\n" + script("mermaid.js") + "\n" + script("rendered.js") + "\n" + script("feedback.js") + "\n" + script("label-color.js") + "\n" + script("tooltips.js") + "\n" + script("hovercards.js") + "\n" + script("autocomplete.js") + "\n" + script("confirmation.js") + "\n" + script("standalone.js") + "\n" + script("errors.js") + "\n" + script("create-menu.js") + "\n" + script("user-menu.js") + "\n" + script("search-bar.js")),
            new Tuple2<>("/[^/]+/[^/]+/?", script("empty-repository.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:new|edit)/.+", script("ace-editor.js") + "\n" + script("commit-dialog.js") + "\n" + script("file-editor.js")),
            new Tuple2<>("/[^/]+/[^/]+/remove/.+", script("commit-dialog.js") + "\n" + script("file-delete.js")),
            new Tuple2<>("/[^/]+/[^/]+/upload/.+", script("commit-dialog.js") + "\n" + script("file-upload.js")),
            new Tuple2<>("/[^/]+/[^/]+(?:/tree/.+)?/?", script("code-menu.js") + "\n" + script("tree.js")),
            new Tuple2<>("/[^/]+/[^/]+(?:/(?:tree|blob|blame|commits)/.+)?/?", script("branch-switcher.js")),
            new Tuple2<>("/[^/]+/[^/]+(?:/.*)?", script("watch.js") + "\n" + script("forks.js")),
            new Tuple2<>("/reset(?:/sent|/form(?:/[^/]+)?)?/?", script("auth.js") + "\n" + script("reset.js")),
            new Tuple2<>("/signin/?", script("auth.js")),
            new Tuple2<>("/register/?", script("picture.js") + "\n" + script("register.js") + "\n" + script("auth.js")),
            new Tuple2<>("/new/?", script("repository-form.js")),
            new Tuple2<>("/(?:search/?|[^/]+/[^/]+/search/?)", script("search.js")),
            new Tuple2<>("/[^/]+/[^/]+(?:/(?:tree|blob|blame|commits|find)/.+)?/?", script("finder.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:blob|blame)/.+", script("syntax.js") + "\n" + script("source-links.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:commits/.+|pull/[0-9]+/commits/?)", script("history.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:issues|pulls)/?", script("issue-list.js") + "\n" + script("labels.js")),
            new Tuple2<>("/[^/]+/[^/]+/issues/(?:labels|priorities)/?", script("labels.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:(?:pull|issues)/[0-9]+|issues/new)/?", script("labels.js") + "\n" + script("conversation.js") + "\n" + script("markdown.js")),
            new Tuple2<>("/[^/]+/[^/]+/releases(?:/.*)?", script("releases.js") + "\n" +
                script("release-form.js") + "\n" + script("editor.js")),
            new Tuple2<>("/[^/]+/[^/]+/(?:issues/milestones|milestone/[0-9]+)/?", script("milestones.js") + "\n" + script("labels.js")),
            new Tuple2<>("/[^/]+/[^/]+/issues/milestones/(?:new|[0-9]+/edit)/?", script("milestone-form.js")),
            new Tuple2<>("/gist(?:/.*)?", script("snippets.js") + "\n" + script("syntax.js")),
            new Tuple2<>("/gist/(?:_new|[^/]+/[^/]+/edit)/?",
                "if (window.ace && !ace.require('ace/ext/modelist')) {\n" + script("ext-modelist.js") + "\n}\n" + script("ace-editor.js") + "\n" + script("snippet-editor.js")),
            new Tuple2<>("/(?:[^/]+|gist/[^/]+/_profile)/?",
                script("profile.js") + "\nif (document.body.classList.contains('gbp-profile-page')) {\n" +
                script("dashboard.js") + "\n" + script("syntax.js") + "\n}"),
            new Tuple2<>("/(?:dashboard/repos/?)?", script("dashboard.js")),
            new Tuple2<>("/dashboard/(?:issues|pulls)(?:/(?:created_by|assigned|mentioned))?/?",
                script("dashboard.js") + "\n" + script("issue-list.js") + "\n" + script("labels.js")),
            new Tuple2<>("/admin/(?:users(?:/.*)?|system|plugins|data|dbviewer|interlis)/?", script("admin.js")),
            new Tuple2<>("/[^/]+/[^/]+/settings(?:/.*)?", script("settings-hooks.js") + "\n" + script("settings.js")),
            new Tuple2<>("/(?:groups/new|[^/]+/_editgroup)/?",
                script("group-form.js") + "\n" + script("picture.js") + "\n" + script("account-settings.js")),
            new Tuple2<>("/[^/]+/_(?:edit|danger_zone|preferences|notifications|application|personalToken|gpg|ssh|hooks(?:/.*)?)/?",
                script("settings-hooks.js") + "\n" + script("picture.js") + "\n" + script("account-settings.js") + "\n" + script("syntax.js")),
            new Tuple2<>("/[^/]+/[^/]+/wiki(?:/.*)?", script("wiki.js")),
            new Tuple2<>("/[^/]+/[^/]+/branches/?", script("branches.js")),
            new Tuple2<>("/[^/]+/[^/]+/compare(?:/.*)?", script("compare.js") + "\n" +
                script("labels.js") + "\n" + script("conversation.js") + "\n" + script("markdown.js") + "\n" + script("history.js") + "\n" + script("files.js")),
            new Tuple2<>("/[^/]+/[^/]+/pull/[0-9]+/files/?", script("files.js") + "\n" + script("markdown.js"))
        )).toList();
    }

    private static String script(String name) {
        try (var input = Plugin.class.getResourceAsStream("/" + name)) {
            if (input == null) throw new IllegalStateException("Missing " + name);
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Could not load " + name, e);
        }
    }
}
