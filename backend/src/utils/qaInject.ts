import fs from "fs";
import path from "path";
import { Request, Response, NextFunction } from "express";
import { GAMES_DIR } from "./gameZip";

/*
 * When the QA tool loads a game with ?mazaa_qa=1, its HTML is served with a
 * small reporter script injected at the top of <head>. The game runs on another
 * origin than the portal, so this is the only way to see its errors: the
 * reporter forwards them to the QA page with postMessage. It changes nothing
 * about how the game runs, and normal players never get it.
 */
const REPORTER = `<script>(function(){
if(window.parent===window)return;
var send=function(kind,data){try{parent.postMessage({source:"mazaa-qa",kind:kind,data:data||{},t:Math.round(performance.now())},"*")}catch(e){}};
var fmt=function(a){try{return typeof a==="string"?a:(a instanceof Error?(a.stack||a.message):JSON.stringify(a))}catch(_){return String(a)}};
window.addEventListener("error",function(e){var t=e.target;
 if(t&&t!==window&&(t.src||t.href)){send("resource-error",{url:t.src||t.href,tag:t.tagName});return}
 send("js-error",{message:String(e.message),source:e.filename,line:e.lineno,col:e.colno})},true);
window.addEventListener("unhandledrejection",function(e){var r=e.reason;send("js-error",{message:"Unhandled promise rejection: "+fmt(r&&r.message||r)})});
["error","warn"].forEach(function(level){var orig=console[level];console[level]=function(){try{send("console",{level:level,message:Array.prototype.map.call(arguments,fmt).join(" ").slice(0,500)})}catch(_){}return orig.apply(console,arguments)}});
var of=window.fetch;if(of){window.fetch=function(i){var u=typeof i==="string"?i:(i&&i.url)||String(i);return of.apply(this,arguments).then(function(r){if(!r.ok)send("resource-error",{url:u,status:r.status});return r},function(err){send("resource-error",{url:u,status:0,message:String(err)});throw err})}}
var xo=XMLHttpRequest.prototype.open,xs=XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open=function(m,u){this.__qaUrl=u;return xo.apply(this,arguments)};
XMLHttpRequest.prototype.send=function(){var x=this;x.addEventListener("loadend",function(){if(x.status===0||x.status>=400)send("resource-error",{url:String(x.__qaUrl),status:x.status})});return xs.apply(this,arguments)};
document.addEventListener("DOMContentLoaded",function(){send("dom-ready")});
window.addEventListener("load",function(){send("load");setTimeout(function(){var c=document.querySelectorAll("canvas");send("canvas",{count:c.length})},3000)});
var frames=0,last=performance.now();(function tick(){frames++;requestAnimationFrame(tick)})();
setInterval(function(){var now=performance.now(),m=performance.memory;send("perf",{fps:Math.round(frames*1000/(now-last)),memMb:m?Math.round(m.usedJSHeapSize/1048576):null,hidden:document.hidden});frames=0;last=now},2000);
window.mazaaGameReady=function(){send("game-ready",{via:"mazaaGameReady"})};
// Old name, kept so games written against it still report ready
window.mythriGameReady=function(){send("game-ready",{via:"mythriGameReady"})};
var tries=0,iv=setInterval(function(){var b=window.bridge;
 if(b&&b.platform&&typeof b.platform.sendMessage==="function"&&!b.__mazaaQa){b.__mazaaQa=true;send("bridge",{platform:b.platform.id||null});
  var sm=b.platform.sendMessage;b.platform.sendMessage=function(msg){send(msg==="game_ready"?"game-ready":"bridge-message",{message:String(msg)});return sm.apply(b.platform,arguments)};
  if(b.advertisement){["showInterstitial","showRewarded","showBanner"].forEach(function(fn){var f=b.advertisement[fn];if(typeof f==="function"){b.advertisement[fn]=function(){send("ad-call",{type:fn});return f.apply(b.advertisement,arguments)}}})}
  clearInterval(iv)}
 if(++tries>1200)clearInterval(iv)},50);
window.addEventListener("message",function(e){if(e.source===parent&&e.data&&e.data.source==="mazaa-qa-host"&&e.data.kind==="visibility"){
 try{Object.defineProperty(document,"hidden",{configurable:true,get:function(){return e.data.hidden}});Object.defineProperty(document,"visibilityState",{configurable:true,get:function(){return e.data.hidden?"hidden":"visible"}})}catch(_){}
 document.dispatchEvent(new Event("visibilitychange"));window.dispatchEvent(new Event(e.data.hidden?"blur":"focus"))}});
send("reporter-ready");
})();</script>`;

/*
 * A much smaller reporter for the public player (?mazaa_live=1). It only sends
 * what the portal needs to notice a broken game: the page load, uncaught
 * errors and files that fail to load. It does not wrap fetch/XHR or console,
 * samples nothing on a timer, and stops after 20 messages.
 */
const LIVE_REPORTER = `<script>(function(){
if(window.parent===window)return;
var n=0,send=function(kind,data){if(++n>20)return;try{parent.postMessage({source:"mazaa-live",kind:kind,data:data||{}},"*")}catch(e){}};
window.addEventListener("error",function(e){var t=e.target;
 if(t&&t!==window&&(t.src||t.href)){send("resource-error",{url:t.src||t.href});return}
 send("js-error",{message:String(e.message)})},true);
window.addEventListener("unhandledrejection",function(e){var r=e.reason;send("js-error",{message:"Unhandled promise rejection: "+String(r&&r.message||r)})});
window.addEventListener("load",function(){send("load")});
send("reporter-ready");
})();</script>`;

/** Returns the page with the QA or live reporter added at the top of <head>. */
export function injectReporter(html: string, mode: "qa" | "live"): string {
  const reporter = mode === "qa" ? REPORTER : LIVE_REPORTER;
  const headMatch = html.match(/<head[^>]*>/i);
  return headMatch ? html.replace(headMatch[0], () => headMatch[0] + reporter) : reporter + html;
}

// Local storage only: adds the reporter on request. With R2 the reporter is written
// into the stored HTML at upload time instead (see storage.ts).
export function qaInject(req: Request, res: Response, next: NextFunction): void {
  // The mythri_* flags are the names from before the rebrand, still accepted for old links
  const q = req.query;
  const mode = q.mazaa_qa === "1" || q.mythri_qa === "1" ? "qa"
    : q.mazaa_live === "1" || q.mythri_live === "1" ? "live" : null;
  if (!mode || !/\.html?$/i.test(req.path)) return next();
  let rel: string;
  try { rel = decodeURIComponent(req.path.replace(/^\/+/, "")); } catch { return next(); }
  const file = path.resolve(GAMES_DIR, rel);
  if (!file.startsWith(GAMES_DIR + path.sep)) return next();

  fs.readFile(file, "utf8", (err, html) => {
    if (err) return next();
    const out = injectReporter(html, mode);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", mode === "qa" ? "no-store" : "no-cache");
    res.send(out);
  });
}
