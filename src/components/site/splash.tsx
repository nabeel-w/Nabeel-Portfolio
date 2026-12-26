/**
 * Runs while the page is still being read. The strip starts hidden, so without JavaScript it never shows.
 * Skipped after the first time in a tab, for links to a section, and for people who prefer reduced motion or save data.
 */
const decide = `try{var s=document.getElementById("splash");if(!sessionStorage.getItem("splash")&&!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(navigator.connection&&navigator.connection.saveData)&&!/bot|crawl|spider/i.test(navigator.userAgent)){sessionStorage.setItem("splash","1");s.hidden=false}}catch(e){}`;

/** A strip over the hero for about a second. CSS alone moves it and takes it away, so it can't get stuck. */
export function Splash() {
  return (
    <>
      <div id="splash" hidden suppressHydrationWarning aria-hidden="true" className="splash room">
        <div className="splash-floor" />
        <div className="splash-runner" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: decide }} />
    </>
  );
}
