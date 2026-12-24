"""Offline smoke test for the web bundle inside the APK, using Playwright."""
import mimetypes
import shutil
from pathlib import Path
from urllib.parse import urlparse
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "appassets.androidplatform.net"


def check(apk, browser):
    for entry in apk.namelist():
        if entry.startswith("assets/"):
            assert apk.read(entry) == (ROOT / entry[7:]).read_bytes(), entry

    errors = []

    def serve_asset(route):
        url = urlparse(route.request.url)
        path = "assets" + url.path
        if url.hostname != HOST or path not in apk.namelist():
            errors.append(path)
            route.abort()
            return
        route.fulfill(body=apk.read(path), content_type=mimetypes.guess_type(path)[0])

    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""
        window.DartlineAndroid = {
          saveCsv(data) { window.csvResult = data },
          printReport(data) { window.reportResult = data }
        }
    """)
    page.route("**/*", serve_asset)
    page.context.set_offline(True)
    page.goto(f"https://{HOST}/index.html")

    def tap(action, parent=""):
        page.locator(f'{parent} [data-a="{action}"]:visible').first.tap()

    def expect(expression):
        assert not errors, errors
        assert page.evaluate(expression), expression

    expect("!appBack()")
    tap("new")
    page.locator("#summary").tap()
    page.fill("#start", "50")
    page.fill("#legs", "1")
    tap("begin")
    page.locator("#disc canvas").tap()
    expect("state.winner?.high === 50 && resultDialog.open")
    tap("resultStats")
    tap("csv")
    expect('csvResult.includes("Alex") && csvResult.includes("Bull")')
    tap("pdf")
    expect('reportResult.includes("Alex") && reportResult.includes("Bull")')
    expect("appBack() && !dialog.open")
    tap("undo")
    tap("keys")
    tap("hit:S10", "#pad")
    expect("state.players[0].score === 40")
    expect("appBack() && home")
    page.reload()
    tap("play", "nav")
    expect("state.players[0].score === 40")
    expect("!navigator.serviceWorker.controller")
    print("APK assets, offline play, victory, export calls, back and resume OK")


if __name__ == "__main__":
    with ZipFile(ROOT / "downloads/Dartline.apk") as package, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(package, browser)
        browser.close()
