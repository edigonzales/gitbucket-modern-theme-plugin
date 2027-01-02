import gitbucket.core.controller.ControllerBase
import io.github.gitbucket.solidbase.model.Version
class Plugin extends gitbucket.core.plugin.Plugin {
  val pluginId = "error-fixture"
  val pluginName = "Isolated error view test"
  val description = "Disposable rendering tests"
  val versions = Seq(new Version("1.0.0"))
  override val controllers = Seq("/*" -> new Fixture())
}
class Fixture extends ControllerBase {
  get("/fixture/failure") { throw new IllegalStateException("Synthetic rendering test") }
  post("/fixture/failure") { throw new IllegalStateException("Synthetic POST test") }
  get("/fixture/start") { "<form method='post' action='/fixture/failure'><button>Submit</button></form>" }
  get("/api/v3/fixture/failure") { throw new IllegalStateException("Synthetic API test") }
  ajaxGet("/fixture/ajax") { throw new IllegalStateException("Synthetic AJAX test") }
}
