var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE4 from "three";
import RAPIER from "@dimforge/rapier3d-compat";

// src/seals.ts
var ELEMENT_COLORS = {
  fuego: "#f97316",
  agua: "#38bdf8",
  tierra: "#d97706",
  aire: "#67e8f9"
};
var ELEMENT_LABELS = {
  fuego: "Fuego",
  agua: "Agua",
  tierra: "Tierra",
  aire: "Aire"
};
var SEALS = {
  1: { id: 1, name: "Tigre", glyph: "\u864E", color: "#fb923c" },
  2: { id: 2, name: "Serpiente", glyph: "\u86C7", color: "#34d399" },
  3: { id: 3, name: "Drag\xF3n", glyph: "\u9F8D", color: "#38bdf8" },
  4: { id: 4, name: "Ave", glyph: "\u9CE5", color: "#a5f3fc" },
  5: { id: 5, name: "Toro", glyph: "\u725B", color: "#f59e0b" },
  6: { id: 6, name: "Mono", glyph: "\u733F", color: "#c084fc" }
};
var SEAL_LIST = [
  SEALS[1],
  SEALS[2],
  SEALS[3],
  SEALS[4],
  SEALS[5],
  SEALS[6]
];
var TECHNIQUES = [
  // 2-seal Basic Techniques
  {
    id: "bola_ignea",
    name: "Bola \xCDgnea",
    element: "fuego",
    tier: "basica",
    seals: [1, 3],
    spiritCost: 18,
    damage: 22,
    description: "Lanza un proyectil ardiente de gran velocidad que explota al impactar.",
    color: ELEMENT_COLORS.fuego
  },
  {
    id: "onda_cortante",
    name: "Onda Cortante",
    element: "agua",
    tier: "basica",
    seals: [3, 2],
    spiritCost: 20,
    damage: 18,
    description: "Libera una oleada creciente de agua a media distancia con fuerte empuje.",
    color: ELEMENT_COLORS.agua
  },
  {
    id: "muro_petreo",
    name: "Muro P\xE9treo",
    element: "tierra",
    tier: "basica",
    seals: [5, 6],
    spiritCost: 22,
    damage: 0,
    description: "Alza un muro de piedra temporal frente a ti y otorga un escudo protector de 2 s.",
    color: ELEMENT_COLORS.tierra
  },
  {
    id: "rafaga_veloz",
    name: "R\xE1faga Veloz",
    element: "aire",
    tier: "basica",
    seals: [4, 1],
    spiritCost: 16,
    damage: 14,
    description: "Impulso a\xE9reo fulminante que repele enemigos cercanos y te permite esquivar.",
    color: ELEMENT_COLORS.aire
  },
  // 4-seal Ultimate Techniques
  {
    id: "tormenta_fuego",
    name: "Tormenta de Fuego",
    element: "fuego",
    tier: "definitiva",
    seals: [1, 3, 1, 4],
    spiritCost: 52,
    damage: 44,
    description: "Invoca un pilar infernal y lluvia de brasas en el objetivo causando da\xF1o masivo.",
    color: "#ef4444"
  },
  {
    id: "prision_acuatica",
    name: "Prisi\xF3n Acu\xE1tica",
    element: "agua",
    tier: "definitiva",
    seals: [3, 2, 3, 6],
    spiritCost: 48,
    damage: 36,
    description: "Encierra al rival en un v\xF3rtice de agua a presi\xF3n que lo ralentiza gravemente.",
    color: "#0ea5e9"
  },
  {
    id: "terremoto_ruinas",
    name: "Terremoto de Ruinas",
    element: "tierra",
    tier: "definitiva",
    seals: [5, 6, 5, 2],
    spiritCost: 50,
    damage: 42,
    description: "Desata una onda s\xEDsmica con agujas de piedra que derriba a cualquier rival en alcance.",
    color: "#ca8a04"
  },
  {
    id: "tifon_cortante",
    name: "Tif\xF3n Cortante",
    element: "aire",
    tier: "definitiva",
    seals: [4, 1, 4, 3],
    spiritCost: 48,
    damage: 40,
    description: "Desencadena un cicl\xF3n espiral que atraviesa la arena con empuje arrollador.",
    color: "#22d3ee"
  }
];
function findExactTechnique(queue) {
  if (queue.length !== 2 && queue.length !== 4) return null;
  for (const tech of TECHNIQUES) {
    if (tech.seals.length === queue.length && tech.seals.every((s, i) => s === queue[i])) {
      return tech;
    }
  }
  return null;
}
function findPrefixTechniques(queue) {
  if (queue.length === 0) return [];
  return TECHNIQUES.filter(
    (t) => t.seals.length >= queue.length && queue.every((s, i) => t.seals[i] === s)
  );
}
function formatSealCombo(seals) {
  return seals.map((s) => `${s}:${SEALS[s].name}`).join(" \u2192 ");
}

// src/arena.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
async function buildRuinsArena(scene, RAPIER2, world) {
  const group = new THREE.Group();
  const obstacles = [];
  const brazierFlames = [];
  const radius = 25.5;
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const loadTex = (url, isColor, repeat = 1) => {
    const t = texLoader.load(url);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    if (isColor) {
      t.colorSpace = THREE.SRGBColorSpace;
    }
    t.anisotropy = 4;
    return t;
  };
  const floorAlbedo = loadTex("assets/textures/ruin_floor.png", true, 12);
  const floorNormal = loadTex("assets/textures/ruin_floor_normal.png", false, 12);
  const floorRough = loadTex("assets/textures/ruin_floor_roughness.png", false, 12);
  const stoneAlbedo = loadTex("assets/textures/ruin_stone.png", true, 1.5);
  const stoneNormal = loadTex("assets/textures/ruin_stone_normal.png", false, 1.5);
  const stoneRough = loadTex("assets/textures/ruin_stone_roughness.png", false, 1.5);
  const stoneMaterial = new THREE.MeshStandardMaterial({
    map: stoneAlbedo,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: stoneRough,
    roughness: 0.9,
    metalness: 0.05
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorAlbedo,
    normalMap: floorNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: floorRough,
    roughness: 0.92,
    metalness: 0.04
  });
  const floorGeo = new THREE.CylinderGeometry(radius + 1.5, radius + 2.8, 1.4, 24);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -0.7;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  const ringGeo = new THREE.RingGeometry(4.2, 4.65, 32);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 13936986,
    emissive: 4927762,
    emissiveIntensity: 0.45,
    roughness: 0.65,
    side: THREE.DoubleSide
  });
  const centerRing = new THREE.Mesh(ringGeo, ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.025;
  centerRing.receiveShadow = true;
  group.add(centerRing);
  const groundBody = world.createRigidBody(RAPIER2.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  world.createCollider(RAPIER2.ColliderDesc.cuboid(radius + 4, 0.5, radius + 4), groundBody);
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(1317680) },
      midColor: { value: new THREE.Color(3812935) },
      horizonColor: { value: new THREE.Color(14255954) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));
  const mtMat = new THREE.MeshStandardMaterial({
    color: 2499380,
    roughness: 0.98,
    flatShading: true
  });
  for (let i = 0; i < 18; i++) {
    const ang = i / 18 * Math.PI * 2;
    const dist = 62 + i % 3 * 14;
    const h = 18 + i % 4 * 9;
    const r = 14 + i % 3 * 6;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtMat);
    cone.position.set(Math.cos(ang) * dist, h * 0.42 - 4, Math.sin(ang) * dist);
    cone.rotation.y = ang * 1.7;
    group.add(cone);
  }
  const [pillarGltf, wallGltf, archGltf] = await Promise.all([
    gltfLoader.loadAsync("assets/models/ruin_pillar.glb"),
    gltfLoader.loadAsync("assets/models/ruin_wall.glb"),
    gltfLoader.loadAsync("assets/models/ruin_arch.glb")
  ]);
  const applyStonePbr = (root) => {
    root.traverse((child) => {
      if (child.isMesh) {
        const mesh = child;
        mesh.material = stoneMaterial;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  };
  applyStonePbr(pillarGltf.scene);
  applyStonePbr(wallGltf.scene);
  applyStonePbr(archGltf.scene);
  const registerStaticBox = (id, cx, cy, cz, hx, hy, hz) => {
    const rb = world.createRigidBody(RAPIER2.RigidBodyDesc.fixed().setTranslation(cx, cy, cz));
    world.createCollider(RAPIER2.ColliderDesc.cuboid(hx, hy, hz), rb);
    obstacles.push({
      id,
      minX: cx - hx,
      maxX: cx + hx,
      minY: cy - hy,
      maxY: cy + hy,
      minZ: cz - hz,
      maxZ: cz + hz
    });
  };
  const archPositions = [
    { x: 0, z: -22.5, rotY: 0 },
    { x: 0, z: 22.5, rotY: Math.PI }
  ];
  archPositions.forEach((ap, idx) => {
    const clone = archGltf.scene.clone(true);
    clone.position.set(ap.x, 0, ap.z);
    clone.rotation.y = ap.rotY;
    group.add(clone);
    registerStaticBox(`arch_${idx}_l`, ap.x - 2.6, 2.5, ap.z, 0.9, 2.5, 0.85);
    registerStaticBox(`arch_${idx}_r`, ap.x + 2.6, 2.5, ap.z, 0.9, 2.5, 0.85);
  });
  const wallPlacements = [
    { x: -6.8, z: 5.5, rotY: 0.28 },
    { x: 6.8, z: 5.5, rotY: -0.28 },
    { x: -6.8, z: -5.5, rotY: -0.28 },
    { x: 6.8, z: -5.5, rotY: 0.28 },
    { x: -13.5, z: 0, rotY: Math.PI / 2 },
    { x: 13.5, z: 0, rotY: Math.PI / 2 }
  ];
  wallPlacements.forEach((wp, idx) => {
    const clone = wallGltf.scene.clone(true);
    clone.position.set(wp.x, 0, wp.z);
    clone.rotation.y = wp.rotY;
    group.add(clone);
    const isVertical = Math.abs(Math.sin(wp.rotY)) > 0.7;
    const hx = isVertical ? 0.65 : 2.25;
    const hz = isVertical ? 2.25 : 0.65;
    registerStaticBox(`wall_${idx}`, wp.x, 1.25, wp.z, hx, 1.25, hz);
  });
  const pillarPlacements = [
    { x: -4.4, z: -0.5, scale: 1, rot: 0.4 },
    { x: 4.4, z: 0.5, scale: 0.95, rot: 2.1 },
    { x: -10.8, z: 11.2, scale: 1.15, rot: 1.2 },
    { x: 10.8, z: 11.2, scale: 1.1, rot: 3.4 },
    { x: -10.8, z: -11.2, scale: 1.12, rot: 2.6 },
    { x: 10.8, z: -11.2, scale: 1.18, rot: 0.8 },
    { x: -18, z: 6.5, scale: 1.25, rot: 1.7 },
    { x: 18, z: -6.5, scale: 1.25, rot: 4.1 }
  ];
  pillarPlacements.forEach((pp, idx) => {
    const clone = pillarGltf.scene.clone(true);
    clone.position.set(pp.x, 0, pp.z);
    clone.scale.setScalar(pp.scale);
    clone.rotation.y = pp.rot;
    group.add(clone);
    const r = 0.82 * pp.scale;
    registerStaticBox(`pillar_${idx}`, pp.x, 2.2 * pp.scale, pp.z, r, 2.2 * pp.scale, r);
  });
  const brazierMat = new THREE.MeshStandardMaterial({ color: 3880242, roughness: 0.85, flatShading: true });
  const flameMat = new THREE.MeshBasicMaterial({ color: 16751421 });
  for (let i = 0; i < 8; i++) {
    const ang = i / 8 * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(ang) * (radius - 1.4);
    const bz = Math.sin(ang) * (radius - 1.4);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.3, 6), brazierMat);
    stand.position.set(bx, 0.65, bz);
    stand.castShadow = true;
    stand.receiveShadow = true;
    group.add(stand);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), flameMat);
    flame.position.set(bx, 1.58, bz);
    group.add(flame);
    brazierFlames.push(flame);
  }
  scene.add(group);
  return { group, obstacles, radius, stoneMaterial, brazierFlames };
}

// src/fighter.ts
import * as THREE2 from "three";
import { GLTFLoader as GLTFLoader2 } from "three/addons/loaders/GLTFLoader.js";
var cachedMonkGltf = null;
async function preloadMonkModel() {
  if (cachedMonkGltf) return;
  const loader = new GLTFLoader2();
  const gltf = await loader.loadAsync("assets/models/monk_warrior.glb");
  cachedMonkGltf = gltf.scene;
}
function createFighterVisual(scene, isLocal) {
  const root = new THREE2.Group();
  const model = cachedMonkGltf ? cachedMonkGltf.clone(true) : new THREE2.Group();
  const box = new THREE2.Box3().setFromObject(model);
  if (!box.isEmpty()) {
    model.position.y -= box.min.y;
  }
  const robeMaterials = [];
  const primaryColor = isLocal ? 2509706 : 9380908;
  const trimColor = isLocal ? 14726748 : 13212754;
  const sashColor = isLocal ? 15891753 : 2760238;
  const emblemColor = isLocal ? 3718648 : 16347926;
  model.traverse((child) => {
    if (child.isMesh) {
      const mesh = child;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const orig = mesh.material;
      if (orig && orig.isMeshStandardMaterial) {
        const cloned = orig.clone();
        if (orig.name === "RobePrimary") {
          cloned.color.setHex(primaryColor);
        } else if (orig.name === "RobeTrim") {
          cloned.color.setHex(trimColor);
        } else if (orig.name === "SashAccent") {
          cloned.color.setHex(sashColor);
        } else if (orig.name === "SpiritSeal") {
          cloned.color.setHex(emblemColor);
          cloned.emissive.setHex(emblemColor);
          cloned.emissiveIntensity = 1.6;
        }
        mesh.material = cloned;
        robeMaterials.push(cloned);
      }
    }
  });
  root.add(model);
  const sealRing = new THREE2.Mesh(
    new THREE2.TorusGeometry(0.36, 0.032, 6, 18),
    new THREE2.MeshBasicMaterial({
      color: 16307331,
      transparent: true,
      opacity: 0
    })
  );
  sealRing.position.set(0, 1.25, 0.55);
  root.add(sealRing);
  const shieldDome = new THREE2.Mesh(
    new THREE2.IcosahedronGeometry(1.18, 1),
    new THREE2.MeshStandardMaterial({
      color: 16096779,
      emissive: 14251782,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.34,
      wireframe: true
    })
  );
  shieldDome.position.y = 1;
  shieldDome.visible = false;
  root.add(shieldDome);
  const slowRing = new THREE2.Mesh(
    new THREE2.CylinderGeometry(0.95, 0.95, 1.9, 12, 1, true),
    new THREE2.MeshBasicMaterial({
      color: 3718648,
      transparent: true,
      opacity: 0.32,
      side: THREE2.DoubleSide
    })
  );
  slowRing.position.y = 0.95;
  slowRing.visible = false;
  root.add(slowRing);
  let hpBarBg = null;
  let hpBarFill = null;
  if (!isLocal) {
    hpBarBg = new THREE2.Mesh(
      new THREE2.PlaneGeometry(1.3, 0.14),
      new THREE2.MeshBasicMaterial({ color: 1446426, side: THREE2.DoubleSide })
    );
    hpBarBg.position.set(0, 2.38, 0);
    root.add(hpBarBg);
    hpBarFill = new THREE2.Mesh(
      new THREE2.PlaneGeometry(1.24, 0.09),
      new THREE2.MeshBasicMaterial({ color: 15680580, side: THREE2.DoubleSide })
    );
    hpBarFill.position.set(0, 2.38, 0.01);
    root.add(hpBarFill);
  }
  scene.add(root);
  return {
    root,
    model,
    hips: model.getObjectByName("Hips") ?? null,
    torso: model.getObjectByName("Torso") ?? null,
    head: model.getObjectByName("Head") ?? null,
    armL: model.getObjectByName("ArmL") ?? null,
    armR: model.getObjectByName("ArmR") ?? null,
    legL: model.getObjectByName("LegL") ?? null,
    legR: model.getObjectByName("LegR") ?? null,
    cape: model.getObjectByName("Cape") ?? null,
    sealRing,
    shieldDome,
    slowRing,
    hpBarBg,
    hpBarFill,
    animTime: 0,
    sealFlashTimer: 0,
    robeMaterials
  };
}
function triggerSealPoseVisual(vis, colorHex) {
  vis.sealFlashTimer = 0.35;
  const mat = vis.sealRing.material;
  mat.color.set(colorHex);
  mat.opacity = 0.92;
  vis.sealRing.scale.setScalar(0.65);
}
function updateFighterVisual(vis, state, camera, dt) {
  vis.root.position.set(state.pos.x, state.pos.y, state.pos.z);
  vis.root.rotation.y = state.yaw;
  const hSpeed = Math.hypot(state.vel.x, state.vel.z);
  vis.animTime += dt * (hSpeed > 0.6 ? 9.5 : 2.6);
  const stride = hSpeed > 0.6 && state.grounded ? Math.sin(vis.animTime) * 0.68 : 0;
  const idleBob = Math.sin(vis.animTime * 0.9) * 0.03;
  if (vis.hips) {
    vis.hips.position.y = 0.9 + (state.alive ? idleBob : -0.45);
  }
  if (vis.legL && vis.legR) {
    if (!state.grounded) {
      vis.legL.rotation.x = -0.45;
      vis.legR.rotation.x = 0.32;
    } else {
      vis.legL.rotation.x = stride;
      vis.legR.rotation.x = -stride;
    }
  }
  if (vis.torso) {
    const lean = state.dashTimer > 0 ? 0.42 : hSpeed > 0.6 ? 0.14 : 0.03;
    vis.torso.rotation.x = state.alive ? lean : 0.55;
  }
  if (vis.cape) {
    vis.cape.rotation.x = -(0.12 + Math.min(hSpeed * 0.06, 0.55) + Math.sin(vis.animTime * 1.3) * 0.08);
  }
  if (vis.armL && vis.armR) {
    if (state.castAnimTimer > 0) {
      vis.armL.rotation.x = -1.45;
      vis.armR.rotation.x = -1.45;
      vis.armL.rotation.z = -0.22;
      vis.armR.rotation.z = 0.22;
    } else if (state.sealQueue.length > 0 || vis.sealFlashTimer > 0) {
      const snap = Math.sin(vis.sealFlashTimer * 24) * 0.25;
      vis.armL.rotation.x = -0.95 + snap;
      vis.armR.rotation.x = -0.95 - snap;
      vis.armL.rotation.z = -0.52;
      vis.armR.rotation.z = 0.52;
    } else {
      vis.armL.rotation.x = -stride * 0.72 + 0.12;
      vis.armR.rotation.x = stride * 0.72 + 0.12;
      vis.armL.rotation.z = 0.12;
      vis.armR.rotation.z = -0.12;
    }
  }
  if (vis.sealFlashTimer > 0) {
    vis.sealFlashTimer = Math.max(0, vis.sealFlashTimer - dt);
    const mat = vis.sealRing.material;
    mat.opacity = vis.sealFlashTimer / 0.35 * 0.9;
    vis.sealRing.rotation.z += dt * 7;
    vis.sealRing.scale.setScalar(1 + (1 - vis.sealFlashTimer / 0.35) * 0.5);
  } else if (state.castAnimTimer > 0 && state.castElement) {
    const mat = vis.sealRing.material;
    mat.color.set(ELEMENT_COLORS[state.castElement]);
    mat.opacity = 0.75;
    vis.sealRing.rotation.z += dt * 11;
    vis.sealRing.scale.setScalar(1.35);
  } else {
    vis.sealRing.material.opacity = 0;
  }
  vis.shieldDome.visible = state.shieldTimer > 0;
  if (vis.shieldDome.visible) {
    vis.shieldDome.rotation.y += dt * 1.8;
  }
  vis.slowRing.visible = state.slowTimer > 0;
  if (vis.slowRing.visible) {
    vis.slowRing.rotation.y -= dt * 3.5;
  }
  const flash = state.hitFlash > 0 ? 0.55 : 0;
  for (const m of vis.robeMaterials) {
    if (m.name !== "SpiritSeal") {
      m.emissive.setRGB(flash, flash * 0.25, flash * 0.15);
    }
  }
  if (vis.hpBarBg && vis.hpBarFill) {
    vis.hpBarBg.quaternion.copy(camera.quaternion);
    vis.hpBarFill.quaternion.copy(camera.quaternion);
    const ratio = Math.max(1e-3, state.hp / state.maxHp);
    vis.hpBarFill.scale.x = ratio;
  }
}

// src/vfx.ts
import * as THREE3 from "three";
var VfxManager = class {
  scene;
  particles = [];
  particleGeo;
  projectiles = [];
  barriers = [];
  areas = [];
  constructor(scene) {
    this.scene = scene;
    this.particleGeo = new THREE3.OctahedronGeometry(0.16, 0);
  }
  spawnBurst(pos, colorHex, count, speed = 6, scale = 1, gravity = 6) {
    const color = new THREE3.Color(colorHex);
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) break;
      const mat = new THREE3.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE3.Mesh(this.particleGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + (Math.random() - 0.5) * 0.4,
        pos.z + (Math.random() - 0.5) * 0.4
      );
      mesh.scale.setScalar(scale * (0.6 + Math.random() * 0.8));
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vel = new THREE3.Vector3(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.abs(Math.sin(phi)) * spd + 1.5,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      this.scene.add(mesh);
      const maxLife = 0.32 + Math.random() * 0.36;
      this.particles.push({ mesh, vel, life: maxLife, maxLife, scale, gravity });
    }
  }
  spawnProjectile(ownerId, techniqueId, element, origin, dir, speed, radius, damage, knockback, isUltimate) {
    const grp = new THREE3.Group();
    const col = new THREE3.Color(ELEMENT_COLORS[element]);
    if (techniqueId === "bola_ignea") {
      const core = new THREE3.Mesh(
        new THREE3.IcosahedronGeometry(radius, 0),
        new THREE3.MeshBasicMaterial({ color: 16773299 })
      );
      const shell = new THREE3.Mesh(
        new THREE3.IcosahedronGeometry(radius * 1.35, 0),
        new THREE3.MeshBasicMaterial({ color: 16347926, transparent: true, opacity: 0.65, wireframe: true })
      );
      grp.add(core, shell);
    } else if (techniqueId === "onda_cortante") {
      const crescent = new THREE3.Mesh(
        new THREE3.TorusGeometry(radius * 1.2, 0.18, 5, 12, Math.PI),
        new THREE3.MeshBasicMaterial({ color: 3718648 })
      );
      crescent.rotation.x = Math.PI / 2;
      crescent.rotation.z = -Math.PI / 2;
      grp.add(crescent);
    } else if (techniqueId === "tifon_cortante") {
      const funnel = new THREE3.Mesh(
        new THREE3.ConeGeometry(radius * 1.15, 3.6, 8, 1, true),
        new THREE3.MeshBasicMaterial({
          color: 6809849,
          transparent: true,
          opacity: 0.65,
          side: THREE3.DoubleSide,
          wireframe: true
        })
      );
      funnel.rotation.x = Math.PI;
      funnel.position.y = 0.6;
      const inner = new THREE3.Mesh(
        new THREE3.CylinderGeometry(radius * 0.45, radius * 0.85, 3.2, 7, 1, true),
        new THREE3.MeshBasicMaterial({ color: 14742270, transparent: true, opacity: 0.45, side: THREE3.DoubleSide })
      );
      inner.position.y = 0.6;
      grp.add(funnel, inner);
    } else {
      const orb = new THREE3.Mesh(
        new THREE3.OctahedronGeometry(radius, 0),
        new THREE3.MeshBasicMaterial({ color: col })
      );
      grp.add(orb);
    }
    grp.position.set(origin.x, origin.y, origin.z);
    const yaw = Math.atan2(dir.x, dir.z);
    grp.rotation.y = yaw;
    this.scene.add(grp);
    const proj = {
      id: `${ownerId}_${Date.now()}_${Math.random()}`,
      ownerId,
      techniqueId,
      element,
      pos: new THREE3.Vector3(origin.x, origin.y, origin.z),
      vel: new THREE3.Vector3(dir.x * speed, dir.y * speed, dir.z * speed),
      radius,
      damage,
      knockback,
      life: isUltimate ? 3.2 : 2.1,
      mesh: grp,
      isUltimate
    };
    this.projectiles.push(proj);
    return proj;
  }
  spawnStoneWall(ownerId, pos, yaw, stoneMaterial) {
    const geo = new THREE3.BoxGeometry(3.4, 2.3, 0.75);
    const mesh = new THREE3.Mesh(geo, stoneMaterial);
    mesh.position.set(pos.x, -1.2, pos.z);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    const isZAligned = Math.abs(Math.sin(yaw)) > 0.7;
    const hx = isZAligned ? 0.55 : 1.75;
    const hz = isZAligned ? 1.75 : 0.55;
    const obstacle = {
      id: `muro_${ownerId}_${Date.now()}`,
      minX: pos.x - hx,
      maxX: pos.x + hx,
      minY: 0,
      maxY: 2.35,
      minZ: pos.z - hz,
      maxZ: pos.z + hz,
      temporary: true
    };
    const barrier = {
      id: obstacle.id,
      ownerId,
      mesh,
      obstacle,
      life: 6,
      targetY: 1.15
    };
    this.barriers.push(barrier);
    this.spawnBurst({ x: pos.x, y: 0.4, z: pos.z }, "#d97706", 14, 5, 1.3, 9);
    return barrier;
  }
  spawnAreaEffect(ownerId, techniqueId, element, pos, radius, damage, duration) {
    const grp = new THREE3.Group();
    grp.position.set(pos.x, 0.05, pos.z);
    if (techniqueId === "tormenta_fuego") {
      const pillar = new THREE3.Mesh(
        new THREE3.CylinderGeometry(radius * 0.75, radius * 0.95, 7.5, 10, 1, true),
        new THREE3.MeshBasicMaterial({
          color: 16347926,
          transparent: true,
          opacity: 0.58,
          side: THREE3.DoubleSide
        })
      );
      pillar.position.y = 3.75;
      const core = new THREE3.Mesh(
        new THREE3.CylinderGeometry(radius * 0.35, radius * 0.48, 7.8, 8, 1, true),
        new THREE3.MeshBasicMaterial({
          color: 16707722,
          transparent: true,
          opacity: 0.75,
          side: THREE3.DoubleSide
        })
      );
      core.position.y = 3.9;
      const ring = new THREE3.Mesh(
        new THREE3.RingGeometry(radius * 0.7, radius, 20),
        new THREE3.MeshBasicMaterial({ color: 15680580, side: THREE3.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      grp.add(pillar, core, ring);
    } else if (techniqueId === "prision_acuatica") {
      const dome = new THREE3.Mesh(
        new THREE3.SphereGeometry(radius * 0.85, 12, 8),
        new THREE3.MeshBasicMaterial({
          color: 959977,
          transparent: true,
          opacity: 0.45,
          wireframe: true
        })
      );
      dome.position.y = 1.4;
      const vortex = new THREE3.Mesh(
        new THREE3.TorusGeometry(radius * 0.85, 0.18, 6, 16),
        new THREE3.MeshBasicMaterial({ color: 8246268 })
      );
      vortex.rotation.x = Math.PI / 2;
      vortex.position.y = 1;
      grp.add(dome, vortex);
    } else if (techniqueId === "terremoto_ruinas") {
      const spikeMat = new THREE3.MeshStandardMaterial({ color: 10576391, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 8; i++) {
        const ang = i / 8 * Math.PI * 2;
        const spike = new THREE3.Mesh(new THREE3.ConeGeometry(0.55, 2.8, 5), spikeMat);
        spike.position.set(Math.cos(ang) * radius * 0.68, 1.1, Math.sin(ang) * radius * 0.68);
        spike.rotation.z = -Math.cos(ang) * 0.25;
        spike.rotation.x = Math.sin(ang) * 0.25;
        grp.add(spike);
      }
      const ring = new THREE3.Mesh(
        new THREE3.RingGeometry(radius * 0.8, radius, 20),
        new THREE3.MeshBasicMaterial({ color: 16096779, side: THREE3.DoubleSide, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = -Math.PI / 2;
      grp.add(ring);
    } else {
      const ring = new THREE3.Mesh(
        new THREE3.TorusGeometry(radius * 0.7, 0.16, 6, 18),
        new THREE3.MeshBasicMaterial({ color: 10875900, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1;
      grp.add(ring);
    }
    this.scene.add(grp);
    const fx = {
      id: `${ownerId}_area_${Date.now()}_${Math.random()}`,
      ownerId,
      techniqueId,
      element,
      pos: new THREE3.Vector3(pos.x, pos.y, pos.z),
      radius,
      damage,
      life: duration,
      maxLife: duration,
      appliedHit: false,
      mesh: grp
    };
    this.areas.push(fx);
    this.spawnBurst({ x: pos.x, y: 1, z: pos.z }, ELEMENT_COLORS[element], 22, 8.5, 1.4, 7);
    return fx;
  }
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 5;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale * ratio);
      p.mesh.material.opacity = ratio;
    }
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      b.life -= dt;
      if (b.life > 0.6) {
        b.mesh.position.y += (b.targetY - b.mesh.position.y) * Math.min(1, dt * 12);
      } else {
        b.mesh.position.y -= dt * 3.5;
      }
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        this.barriers.splice(i, 1);
      }
    }
    for (let i = this.areas.length - 1; i >= 0; i--) {
      const a = this.areas[i];
      a.life -= dt;
      a.mesh.rotation.y += dt * 3.8;
      const t = 1 - a.life / a.maxLife;
      if (a.techniqueId === "rafaga_veloz") {
        a.mesh.scale.setScalar(0.5 + t * 1.4);
      } else if (a.life < 0.35) {
        a.mesh.scale.setScalar(Math.max(0.05, a.life / 0.35));
      }
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        this.areas.splice(i, 1);
      }
    }
  }
  clearAll() {
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const b of this.barriers) this.scene.remove(b.mesh);
    for (const a of this.areas) this.scene.remove(a.mesh);
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.projectiles = [];
    this.barriers = [];
    this.areas = [];
    this.particles = [];
  }
};

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm = null;
  sfx = /* @__PURE__ */ new Map();
  unlocked = false;
  muted = false;
  constructor() {
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_ruins.mp3"],
      loop: true,
      volume: 0.34,
      preload: true
    });
    const files = {
      seal_1: { file: "assets/audio/seal_1.wav", vol: 0.65 },
      seal_2: { file: "assets/audio/seal_2.wav", vol: 0.65 },
      seal_3: { file: "assets/audio/seal_3.wav", vol: 0.65 },
      seal_4: { file: "assets/audio/seal_4.wav", vol: 0.65 },
      seal_5: { file: "assets/audio/seal_5.wav", vol: 0.65 },
      seal_6: { file: "assets/audio/seal_6.wav", vol: 0.65 },
      cast_fuego: { file: "assets/audio/cast_fire.wav", vol: 0.72 },
      cast_agua: { file: "assets/audio/cast_water.wav", vol: 0.72 },
      cast_tierra: { file: "assets/audio/cast_earth.wav", vol: 0.78 },
      cast_aire: { file: "assets/audio/cast_air.wav", vol: 0.72 },
      cast_ultimate: { file: "assets/audio/cast_ultimate.wav", vol: 0.82 },
      dash: { file: "assets/audio/dash.wav", vol: 0.6 },
      hit: { file: "assets/audio/hit.wav", vol: 0.75 },
      shield: { file: "assets/audio/shield_block.wav", vol: 0.72 },
      cancel: { file: "assets/audio/cancel.wav", vol: 0.5 },
      victory: { file: "assets/audio/victory.wav", vol: 0.75 },
      defeat: { file: "assets/audio/defeat.wav", vol: 0.75 }
    };
    for (const [key, cfg] of Object.entries(files)) {
      this.sfx.set(
        key,
        new import_howler.Howl({
          src: [cfg.file],
          volume: cfg.vol,
          preload: true
        })
      );
    }
  }
  unlockAndStartBgm() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
        import_howler.Howler.ctx.resume().catch(() => {
        });
      }
      if (this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    } catch {
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    import_howler.Howler.mute(this.muted);
    return this.muted;
  }
  isMuted() {
    return this.muted;
  }
  playSeal(id) {
    this.play(`seal_${id}`);
  }
  playCast(element, isUltimate) {
    this.play(`cast_${element}`);
    if (isUltimate) {
      this.play("cast_ultimate");
    }
  }
  play(key) {
    if (!this.unlocked || this.muted) return;
    const h = this.sfx.get(key);
    if (h) {
      try {
        h.play();
      } catch {
      }
    }
  }
};

// src/multiplayer.ts
var CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var HEARTBEAT_MS = 1400;
var STALE_TIMEOUT_MS = 7e3;
function generateRoomCode(length = 5) {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}
var PrivateRoomSession = class {
  roomCode;
  role;
  peerId;
  playerName;
  ready = false;
  joinedAt;
  members = /* @__PURE__ */ new Map();
  seenMsgIds = [];
  seenMsgSet = /* @__PURE__ */ new Set();
  lastMatchId = null;
  msgSeq = 0;
  channel = null;
  callbacks;
  storageHandler = null;
  unloadHandler = null;
  storageKey;
  heartbeatInterval = null;
  disposed = false;
  constructor(roomCode, role, playerName, callbacks) {
    this.roomCode = roomCode.trim().toUpperCase();
    this.role = role;
    this.playerName = playerName;
    this.joinedAt = Date.now();
    this.peerId = `${role}_${Math.random().toString(36).slice(2, 8)}`;
    this.callbacks = callbacks;
    this.storageKey = `sombra_sellos_room_${this.roomCode}`;
    this.members.set(this.peerId, {
      id: this.peerId,
      name: this.playerName,
      role: this.role,
      ready: this.ready,
      joinedAt: this.joinedAt,
      lastSeen: Date.now()
    });
    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(`sombra-sellos-${this.roomCode}`);
        this.channel.onmessage = (ev) => {
          this.handleMessage(ev.data);
        };
      } catch {
        this.channel = null;
      }
    }
    this.storageHandler = (ev) => {
      if (ev.key !== this.storageKey || !ev.newValue) return;
      try {
        const msg = JSON.parse(ev.newValue);
        this.handleMessage(msg);
      } catch {
      }
    };
    window.addEventListener("storage", this.storageHandler);
    this.unloadHandler = () => {
      this.send({ type: "leave" });
    };
    window.addEventListener("beforeunload", this.unloadHandler);
    this.send({ type: "hello", payload: this.getSelfPresence() });
    this.heartbeatInterval = window.setInterval(() => {
      if (this.disposed) return;
      const now = Date.now();
      const self = this.members.get(this.peerId);
      if (self) self.lastSeen = now;
      this.send({ type: "presence", payload: this.getSelfPresence() });
      let pruned = false;
      for (const [id, m] of this.members.entries()) {
        if (id !== this.peerId && now - m.lastSeen > STALE_TIMEOUT_MS) {
          this.members.delete(id);
          pruned = true;
          this.callbacks.onPeerDisconnected(id, this.getMembers());
        }
      }
      if (pruned) {
        this.emitMembersChanged();
      }
    }, HEARTBEAT_MS);
  }
  get connected() {
    return this.members.size >= 2;
  }
  get isReady() {
    return this.ready;
  }
  getMembers() {
    return Array.from(this.members.values()).sort((a, b) => {
      if (a.role !== b.role) return a.role === "host" ? -1 : 1;
      if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
      return a.id.localeCompare(b.id);
    }).map(({ id, name, role, ready, joinedAt }) => ({ id, name, role, ready, joinedAt }));
  }
  canStartMatch() {
    if (this.role !== "host") return false;
    if (this.members.size < 2) return false;
    for (const m of this.members.values()) {
      if (!m.ready) return false;
    }
    return true;
  }
  setPlayerName(name) {
    if (!name || name === this.playerName) return;
    this.playerName = name;
    const self = this.members.get(this.peerId);
    if (self) {
      self.name = name;
      self.lastSeen = Date.now();
    }
    this.emitMembersChanged();
    this.send({ type: "presence", payload: this.getSelfPresence() });
  }
  setReady(ready) {
    if (this.ready === ready) return;
    this.ready = ready;
    const self = this.members.get(this.peerId);
    if (self) {
      self.ready = ready;
      self.lastSeen = Date.now();
    }
    this.emitMembersChanged();
    this.send({ type: "presence", payload: this.getSelfPresence() });
  }
  toggleReady() {
    this.setReady(!this.ready);
    return this.ready;
  }
  startMatch() {
    if (!this.canStartMatch()) return false;
    const matchId = `${this.peerId}_${Date.now()}`;
    this.lastMatchId = matchId;
    const members = this.getMembers();
    this.send({
      type: "start_match",
      payload: { matchId, members }
    });
    this.callbacks.onMatchStart(members);
    return true;
  }
  returnToLobby() {
    this.ready = false;
    const self = this.members.get(this.peerId);
    if (self) {
      self.ready = false;
      self.lastSeen = Date.now();
    }
    this.send({ type: "return_lobby", payload: this.getSelfPresence() });
    this.emitMembersChanged();
  }
  getSelfPresence() {
    return {
      id: this.peerId,
      name: this.playerName,
      role: this.role,
      ready: this.ready,
      joinedAt: this.joinedAt
    };
  }
  emitMembersChanged() {
    this.callbacks.onMembersChanged(this.getMembers());
  }
  rememberMsgId(msgId) {
    if (!msgId) return true;
    if (this.seenMsgSet.has(msgId)) return false;
    this.seenMsgSet.add(msgId);
    this.seenMsgIds.push(msgId);
    if (this.seenMsgIds.length > 96) {
      const oldest = this.seenMsgIds.shift();
      if (oldest) this.seenMsgSet.delete(oldest);
    }
    return true;
  }
  upsertRemoteMember(senderId, payload) {
    if (!payload || typeof payload.name !== "string") return false;
    const now = Date.now();
    const role = payload.role === "host" ? "host" : "guest";
    const ready = Boolean(payload.ready);
    const joinedAt = typeof payload.joinedAt === "number" ? payload.joinedAt : now;
    const existing = this.members.get(senderId);
    if (!existing) {
      this.members.set(senderId, {
        id: senderId,
        name: payload.name,
        role,
        ready,
        joinedAt,
        lastSeen: now
      });
      return true;
    }
    const changed = existing.name !== payload.name || existing.role !== role || existing.ready !== ready;
    existing.name = payload.name;
    existing.role = role;
    existing.ready = ready;
    existing.lastSeen = now;
    return changed;
  }
  handleMessage(msg) {
    if (this.disposed) return;
    if (!msg || msg.senderId === this.peerId || msg.roomCode !== this.roomCode) return;
    if (!this.rememberMsgId(msg.msgId)) return;
    if (msg.type === "hello") {
      const changed = this.upsertRemoteMember(msg.senderId, msg.payload);
      this.send({ type: "presence", payload: this.getSelfPresence() });
      if (changed) {
        this.emitMembersChanged();
      }
    } else if (msg.type === "presence") {
      const changed = this.upsertRemoteMember(msg.senderId, msg.payload);
      if (changed) {
        this.emitMembersChanged();
      }
    } else if (msg.type === "start_match") {
      const matchId = msg.payload?.matchId ?? null;
      if (matchId && matchId === this.lastMatchId) return;
      this.lastMatchId = matchId;
      if (Array.isArray(msg.payload?.members)) {
        for (const m of msg.payload.members) {
          if (m.id && m.id !== this.peerId) {
            this.upsertRemoteMember(m.id, m);
          }
        }
      }
      this.callbacks.onMatchStart(this.getMembers());
    } else if (msg.type === "return_lobby") {
      this.upsertRemoteMember(msg.senderId, { ...msg.payload ?? {}, ready: false });
      this.ready = false;
      const self = this.members.get(this.peerId);
      if (self) self.ready = false;
      this.emitMembersChanged();
      this.callbacks.onReturnToLobby();
    } else if (msg.type === "state" && msg.payload) {
      const m = this.members.get(msg.senderId);
      if (m) m.lastSeen = Date.now();
      this.callbacks.onRemoteState(msg.payload);
    } else if (msg.type === "cast" && msg.payload) {
      this.callbacks.onRemoteCast(msg.payload);
    } else if (msg.type === "hit" && msg.payload) {
      this.callbacks.onRemoteDamage(msg.payload);
    } else if (msg.type === "rematch") {
      this.callbacks.onRemoteRematch();
    } else if (msg.type === "leave") {
      if (this.members.delete(msg.senderId)) {
        const remaining = this.getMembers();
        this.emitMembersChanged();
        this.callbacks.onPeerDisconnected(msg.senderId, remaining);
      }
    }
  }
  send(partial) {
    const msg = {
      ...partial,
      msgId: `${this.peerId}_${++this.msgSeq}_${Date.now()}`,
      senderId: this.peerId,
      roomCode: this.roomCode
    };
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {
      }
    }
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify({ ...msg, _t: Date.now() }));
    } catch {
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.send({ type: "leave" });
    if (this.heartbeatInterval !== null) {
      window.clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.storageHandler) {
      window.removeEventListener("storage", this.storageHandler);
      this.storageHandler = null;
    }
    if (this.unloadHandler) {
      window.removeEventListener("beforeunload", this.unloadHandler);
      this.unloadHandler = null;
    }
  }
};

// src/ai.ts
var MartialAiController = class {
  strafeDir = 1;
  strafeTimer = 1.6;
  castDecisionTimer = 1.4;
  weavingTech = null;
  weaveStepTimer = 0;
  reset() {
    this.strafeDir = 1;
    this.strafeTimer = 1.6;
    this.castDecisionTimer = 1.4;
    this.weavingTech = null;
    this.weaveStepTimer = 0;
  }
  update(ai, target, dt, onWeaveSeal) {
    const action = {
      moveX: 0,
      moveZ: 0,
      jump: false,
      dash: false,
      castTechnique: null
    };
    if (!ai.alive || !target.alive || ai.stunTimer > 0) return action;
    const dx = target.pos.x - ai.pos.x;
    const dz = target.pos.z - ai.pos.z;
    const dist = Math.hypot(dx, dz) || 1e-3;
    const nx = dx / dist;
    const nz = dz / dist;
    ai.yaw = Math.atan2(dx, dz);
    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir = Math.random() > 0.5 ? 1 : -1;
      this.strafeTimer = 1.2 + Math.random() * 1.4;
    }
    const forwardBias = dist > 15.5 ? 0.85 : dist < 7.5 ? -0.75 : 0.1;
    const perpX = -nz * this.strafeDir;
    const perpZ = nx * this.strafeDir;
    action.moveX = nx * forwardBias + perpX * 0.82;
    action.moveZ = nz * forwardBias + perpZ * 0.82;
    if (ai.dashCooldown <= 0 && (target.sealQueue.length >= 2 || dist < 6.5) && Math.random() < dt * 0.85) {
      action.dash = true;
    }
    if (this.weavingTech) {
      this.weaveStepTimer -= dt;
      if (this.weaveStepTimer <= 0) {
        const nextIdx = ai.sealQueue.length;
        if (nextIdx < this.weavingTech.seals.length) {
          const nextSeal = this.weavingTech.seals[nextIdx];
          ai.sealQueue.push(nextSeal);
          onWeaveSeal(nextSeal);
          this.weaveStepTimer = 0.28;
        } else {
          if (ai.spirit >= this.weavingTech.spiritCost) {
            action.castTechnique = this.weavingTech;
          }
          ai.sealQueue = [];
          this.weavingTech = null;
          this.castDecisionTimer = 1.5 + Math.random() * 1.2;
        }
      }
    } else {
      this.castDecisionTimer -= dt;
      if (this.castDecisionTimer <= 0 && ai.spirit >= 20) {
        const affordable = TECHNIQUES.filter((t) => {
          if (ai.spirit < t.spiritCost + 4) return false;
          if (t.tier === "definitiva" && Math.random() > 0.35) return false;
          if (t.id === "terremoto_ruinas" && dist > 10) return false;
          if (t.id === "muro_petreo" && ai.hp > 65 && Math.random() > 0.3) return false;
          return true;
        });
        if (affordable.length > 0) {
          this.weavingTech = affordable[Math.floor(Math.random() * affordable.length)];
          ai.sealQueue = [];
          this.weaveStepTimer = 0.22;
        } else {
          this.castDecisionTimer = 0.8;
        }
      }
    }
    return action;
  }
};

// src/ui.ts
var GameUi = class {
  titleOverlay = document.getElementById("title-overlay");
  lobbyOverlay = document.getElementById("lobby-overlay");
  hudLayer = document.getElementById("hud-layer");
  guideModal = document.getElementById("guide-modal");
  gameoverOverlay = document.getElementById("gameover-overlay");
  crosshair = document.getElementById("crosshair");
  playerNameInput = document.getElementById("input-player-name");
  lobbyNameInput = document.getElementById("input-lobby-name");
  roomCodeInput = document.getElementById("input-room-code");
  titleError = document.getElementById("title-error");
  lobbyTitle = document.getElementById("lobby-title");
  lobbyRoleBadge = document.getElementById("lobby-role-badge");
  lobbyCodeText = document.getElementById("lobby-code-text");
  lobbyReadyCount = document.getElementById("lobby-ready-count");
  lobbyMemberList = document.getElementById("lobby-member-list");
  lobbyStatus = document.getElementById("lobby-status");
  btnCopyCode = document.getElementById("btn-copy-code");
  btnLobbyReady = document.getElementById("btn-lobby-ready");
  btnLobbyStart = document.getElementById("btn-lobby-start");
  playerNameEl = document.getElementById("hud-player-name");
  hpText = document.getElementById("hud-hp-text");
  hpBar = document.getElementById("hud-hp-bar");
  spiritText = document.getElementById("hud-spirit-text");
  spiritBar = document.getElementById("hud-spirit-bar");
  dashStatus = document.getElementById("hud-dash-status");
  camHint = document.getElementById("hud-cam-hint");
  modeLabel = document.getElementById("hud-mode-label");
  scorePlayer = document.getElementById("hud-score-player");
  scoreRival = document.getElementById("hud-score-rival");
  timerEl = document.getElementById("hud-timer");
  calloutBanner = document.getElementById("callout-banner");
  rivalName = document.getElementById("hud-rival-name");
  rivalHpText = document.getElementById("hud-rival-hp-text");
  rivalHpBar = document.getElementById("hud-rival-hp-bar");
  rivalStatus = document.getElementById("hud-rival-status");
  sealSlots = Array.from(document.querySelectorAll(".seal-slot"));
  sealPreviewName = document.getElementById("seal-preview-name");
  sealPreviewHint = document.getElementById("seal-preview-hint");
  sealKeysRow = document.getElementById("seal-keys-row");
  btnMute = document.getElementById("btn-toggle-mute");
  gameoverTitle = document.getElementById("gameover-title");
  gameoverSubtitle = document.getElementById("gameover-subtitle");
  gameoverStats = document.getElementById("gameover-stats");
  btnGameoverLobby = document.getElementById("btn-gameover-lobby");
  guideOpen = false;
  calloutTimeout = null;
  constructor(handlers) {
    document.getElementById("btn-play-ai").addEventListener("click", () => handlers.onStartAi());
    document.getElementById("btn-create-room").addEventListener("click", () => handlers.onCreateRoom());
    document.getElementById("btn-join-room").addEventListener("click", () => {
      const code = this.roomCodeInput.value.trim().toUpperCase();
      if (code.length < 4) {
        this.titleError.textContent = "Introduce un c\xF3digo de sala v\xE1lido (4\u20136 caracteres).";
        return;
      }
      this.titleError.textContent = "";
      handlers.onJoinRoom(code);
    });
    this.roomCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        document.getElementById("btn-join-room").click();
      }
    });
    this.playerNameInput.addEventListener("input", () => {
      const val = this.playerNameInput.value;
      if (this.lobbyNameInput.value !== val) {
        this.lobbyNameInput.value = val;
      }
      handlers.onPlayerNameChange(val);
    });
    this.lobbyNameInput.addEventListener("input", () => {
      const val = this.lobbyNameInput.value;
      if (this.playerNameInput.value !== val) {
        this.playerNameInput.value = val;
      }
      handlers.onPlayerNameChange(val);
    });
    document.getElementById("btn-lobby-back").addEventListener("click", () => handlers.onLobbyBack());
    this.btnCopyCode.addEventListener("click", () => handlers.onCopyCode());
    this.btnLobbyReady.addEventListener("click", () => handlers.onToggleReady());
    this.btnLobbyStart.addEventListener("click", () => handlers.onStartRoomMatch());
    document.getElementById("btn-toggle-guide").addEventListener("click", () => this.toggleGuide());
    document.getElementById("btn-close-guide").addEventListener("click", () => this.setGuideOpen(false));
    this.btnMute.addEventListener("click", () => {
      const muted = handlers.onToggleMute();
      this.btnMute.textContent = muted ? "Audio: No" : "Audio: S\xED";
    });
    document.getElementById("btn-exit-menu").addEventListener("click", () => handlers.onExitToMenu());
    document.getElementById("btn-rematch").addEventListener("click", () => handlers.onRematch());
    this.btnGameoverLobby.addEventListener("click", () => handlers.onReturnToLobby());
    document.getElementById("btn-gameover-menu").addEventListener("click", () => handlers.onExitToMenu());
    this.populateSealButtons(handlers.onSealClick);
    this.populateGuideModal();
  }
  setPlayerNameInputs(name) {
    if (document.activeElement !== this.playerNameInput) {
      this.playerNameInput.value = name;
    }
    if (document.activeElement !== this.lobbyNameInput) {
      this.lobbyNameInput.value = name;
    }
  }
  populateSealButtons(onClick) {
    this.sealKeysRow.innerHTML = "";
    for (const s of SEAL_LIST) {
      const el = document.createElement("button");
      el.className = "seal-key-badge";
      el.type = "button";
      el.innerHTML = `<span class="key-cap">${s.id}</span><span class="seal-glyph" style="color:${s.color}">${s.glyph}</span><span>${s.name}</span>`;
      el.addEventListener("click", () => onClick(s.id));
      this.sealKeysRow.appendChild(el);
    }
  }
  populateGuideModal() {
    const basics = document.getElementById("guide-basics");
    const ults = document.getElementById("guide-ultimates");
    basics.innerHTML = "";
    ults.innerHTML = "";
    for (const t of TECHNIQUES) {
      const card = document.createElement("div");
      card.className = "tech-row";
      card.style.borderLeftColor = ELEMENT_COLORS[t.element];
      card.innerHTML = `
        <div class="tech-row-top">
          <span class="tech-name">${t.name} <span style="font-size:12px; color:${ELEMENT_COLORS[t.element]}">(${ELEMENT_LABELS[t.element]})</span></span>
          <span class="tech-cost">${t.spiritCost} ESP</span>
        </div>
        <div class="tech-combo">${formatSealCombo(t.seals)}</div>
        <div class="tech-desc">${t.description}</div>
      `;
      if (t.tier === "basica") {
        basics.appendChild(card);
      } else {
        ults.appendChild(card);
      }
    }
  }
  setScreen(screen) {
    this.titleOverlay.style.display = screen === "title" ? "flex" : "none";
    this.lobbyOverlay.style.display = screen === "lobby" ? "flex" : "none";
    this.hudLayer.style.display = screen === "playing" ? "flex" : "none";
    this.gameoverOverlay.style.display = screen === "gameover" ? "flex" : "none";
    this.crosshair.style.display = screen === "playing" ? "block" : "none";
    if (screen !== "playing") {
      this.setGuideOpen(false);
    }
  }
  updateLobby(snapshot) {
    const { roomCode, isHost, localId, members, canStart } = snapshot;
    this.lobbyTitle.textContent = "Sala Privada PvP";
    this.lobbyRoleBadge.textContent = isHost ? "ANFITRI\xD3N" : "INVITADO";
    this.lobbyRoleBadge.classList.toggle("is-guest", !isHost);
    this.lobbyCodeText.textContent = roomCode;
    const total = members.length;
    const readyCount = members.filter((m) => m.ready).length;
    this.lobbyReadyCount.textContent = `${readyCount}/${total} Listos`;
    this.lobbyMemberList.innerHTML = "";
    for (const member of members) {
      const isLocal = member.id === localId;
      const row = document.createElement("div");
      row.className = "member-row";
      if (isLocal) row.classList.add("is-local");
      if (member.ready) row.classList.add("is-ready");
      const left = document.createElement("div");
      left.className = "member-left";
      const dot = document.createElement("span");
      dot.className = "member-dot";
      left.appendChild(dot);
      const nameEl = document.createElement("span");
      nameEl.className = "member-name";
      nameEl.textContent = member.name;
      left.appendChild(nameEl);
      if (isLocal) {
        const selfTag = document.createElement("span");
        selfTag.className = "badge-self";
        selfTag.textContent = "(T\xFA)";
        left.appendChild(selfTag);
      }
      if (member.role === "host") {
        const hostBadge = document.createElement("span");
        hostBadge.className = "badge-host";
        hostBadge.textContent = "\u2605 Anfitri\xF3n";
        left.appendChild(hostBadge);
      }
      const statusPill = document.createElement("span");
      statusPill.className = `status-pill ${member.ready ? "ready" : "waiting"}`;
      statusPill.textContent = member.ready ? "\u2713 Listo" : "Esperando";
      row.appendChild(left);
      row.appendChild(statusPill);
      this.lobbyMemberList.appendChild(row);
    }
    const localMember = members.find((m) => m.id === localId);
    const localReady = Boolean(localMember?.ready);
    this.btnLobbyReady.classList.toggle("is-ready", localReady);
    this.btnLobbyReady.textContent = localReady ? "\u2713 Listo" : "Marcar Listo";
    this.btnLobbyStart.style.display = isHost ? "inline-block" : "none";
    this.btnLobbyStart.disabled = !canStart;
    const allReady = total >= 2 && readyCount === total;
    this.lobbyStatus.classList.toggle("all-ready", allReady);
    if (total < 2) {
      this.lobbyStatus.textContent = isHost ? "Comparte el c\xF3digo de sala con tus amigos. Se necesitan al menos 2 integrantes para iniciar la partida." : `Conectando a la sala ${roomCode}... Esperando respuesta del anfitri\xF3n.`;
    } else if (!allReady) {
      if (isHost) {
        this.lobbyStatus.textContent = `Esperando a que todos marquen \xABListo\xBB (${readyCount}/${total}) para habilitar \xABIniciar Partida\xBB.`;
      } else if (!localReady) {
        this.lobbyStatus.textContent = "Pulsa \xABMarcar Listo\xBB cuando est\xE9s preparado para comenzar el duelo.";
      } else {
        this.lobbyStatus.textContent = `Est\xE1s listo. Esperando a los dem\xE1s integrantes (${readyCount}/${total})...`;
      }
    } else {
      this.lobbyStatus.textContent = isHost ? "\xA1Todos los integrantes est\xE1n listos! Pulsa \xABIniciar Partida\xBB para comenzar." : "\xA1Todos est\xE1n listos! Esperando a que el anfitri\xF3n inicie la partida...";
    }
  }
  setCopyFeedback() {
    this.btnCopyCode.textContent = "\xA1Copiado!";
    window.setTimeout(() => {
      this.btnCopyCode.textContent = "Copiar C\xF3digo";
    }, 1500);
  }
  isGuideOpen() {
    return this.guideOpen;
  }
  setGuideOpen(open) {
    this.guideOpen = open;
    this.guideModal.style.display = open ? "flex" : "none";
  }
  toggleGuide() {
    this.setGuideOpen(!this.guideOpen);
    return this.guideOpen;
  }
  showCallout(text, colorHex = "#f8d483") {
    this.calloutBanner.textContent = text;
    this.calloutBanner.style.borderColor = colorHex;
    this.calloutBanner.style.color = colorHex;
    this.calloutBanner.classList.add("visible");
    if (this.calloutTimeout !== null) {
      window.clearTimeout(this.calloutTimeout);
    }
    this.calloutTimeout = window.setTimeout(() => {
      this.calloutBanner.classList.remove("visible");
    }, 1850);
  }
  updateHud(player, rival, mode, roomCode, roundTime, stats, pointerLocked, aimedAtRival) {
    this.playerNameEl.textContent = `${player.name} (T\xFA)`;
    this.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.hpBar.style.width = `${Math.max(0, player.hp / player.maxHp * 100)}%`;
    this.spiritText.textContent = `${Math.floor(player.spirit)} / ${player.maxSpirit}`;
    this.spiritBar.style.width = `${Math.max(0, player.spirit / player.maxSpirit * 100)}%`;
    this.dashStatus.textContent = player.dashCooldown <= 0 ? "Evasi\xF3n [Shift]: Lista" : `Evasi\xF3n: ${player.dashCooldown.toFixed(1)}s`;
    this.camHint.textContent = pointerLocked ? "Esc: soltar c\xE1mara" : "Clic: girar c\xE1mara";
    this.modeLabel.textContent = mode === "ai" ? "PR\xC1CTICA" : `SALA ${roomCode ?? ""}`;
    this.scorePlayer.textContent = String(stats.wins);
    this.scoreRival.textContent = String(stats.rivalWins);
    const mins = Math.floor(Math.max(0, roundTime) / 60);
    const secs = Math.floor(Math.max(0, roundTime) % 60);
    this.timerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    this.rivalName.textContent = rival.name;
    this.rivalHpText.textContent = `${Math.ceil(rival.hp)} / ${rival.maxHp}`;
    this.rivalHpBar.style.width = `${Math.max(0, rival.hp / rival.maxHp * 100)}%`;
    if (rival.slowTimer > 0) {
      this.rivalStatus.textContent = "Atrapado en Prisi\xF3n Acu\xE1tica";
    } else if (rival.shieldTimer > 0) {
      this.rivalStatus.textContent = "Protegido por Muro P\xE9treo";
    } else if (rival.sealQueue.length > 0) {
      this.rivalStatus.textContent = `Tejiendo sellos (${rival.sealQueue.length})...`;
    } else {
      this.rivalStatus.textContent = "En guardia";
    }
    this.crosshair.classList.toggle("locked", aimedAtRival);
    for (let i = 0; i < 4; i++) {
      const slot = this.sealSlots[i];
      const sid = player.sealQueue[i];
      if (sid) {
        const def = SEALS[sid];
        slot.textContent = def.glyph;
        slot.style.borderColor = def.color;
        slot.style.color = def.color;
        slot.classList.add("filled");
      } else {
        slot.textContent = "\xB7";
        slot.style.borderColor = "rgba(212, 175, 106, 0.38)";
        slot.style.color = "#7e7360";
        slot.classList.remove("filled");
      }
    }
    const exact = findExactTechnique(player.sealQueue);
    const prefixes = findPrefixTechniques(player.sealQueue);
    if (exact) {
      const enough = player.spirit >= exact.spiritCost;
      this.sealPreviewName.textContent = `${exact.name} (${exact.spiritCost} ESP)`;
      this.sealPreviewName.style.color = enough ? exact.color : "#f87171";
      const hasLonger = prefixes.some((p) => p.seals.length > player.sealQueue.length);
      this.sealPreviewHint.textContent = enough ? hasLonger ? "Clic Der / E para lanzar \xB7 o sigue tejiendo Definitiva" : "\xA1Lista! Pulsa Clic Der o E para lanzar" : "Esp\xEDritu insuficiente \u2014 espera regeneraci\xF3n";
    } else if (player.sealQueue.length > 0 && prefixes.length > 0) {
      const nextNames = prefixes.map((p) => p.name).slice(0, 2).join(" / ");
      this.sealPreviewName.textContent = `Tejiendo: ${nextNames}`;
      this.sealPreviewName.style.color = "#f8d483";
      this.sealPreviewHint.textContent = "Contin\xFAa la secuencia \xB7 Q para cancelar";
    } else if (player.sealQueue.length > 0) {
      this.sealPreviewName.textContent = "Combinaci\xF3n sin arte conocida";
      this.sealPreviewName.style.color = "#fca5a5";
      this.sealPreviewHint.textContent = "Pulsa Q para reiniciar los sellos \xB7 H ver C\xF3dice";
    } else {
      this.sealPreviewName.textContent = "Teje 2 sellos (B\xE1sica) o 4 (Definitiva)";
      this.sealPreviewName.style.color = "#f4ead5";
      this.sealPreviewHint.textContent = "Ej: 1\u21923 Bola \xCDgnea \xB7 5\u21926 Muro P\xE9treo \xB7 H Gu\xEDa";
    }
  }
  showGameOver(playerWon, stats, inPvpRoom) {
    this.gameoverTitle.textContent = playerWon ? "\xA1VICTORIA!" : "DERROTA";
    this.gameoverTitle.style.color = playerWon ? "#f8d483" : "#f87171";
    this.gameoverSubtitle.textContent = playerWon ? "Tu dominio de los sellos elementales ha prevalecido en las ruinas." : "Tu rival te ha superado en este duelo. \xA1Prep\xE1rate para la revancha!";
    this.gameoverStats.innerHTML = `
      <div>Da\xF1o infligido</div><div class="mono" style="text-align:right; color:#fb923c;">${Math.round(stats.damageDealt)}</div>
      <div>T\xE9cnicas lanzadas</div><div class="mono" style="text-align:right; color:#38bdf8;">${stats.techniquesCast}</div>
      <div>Sellos tejidos</div><div class="mono" style="text-align:right; color:#f8d483;">${stats.sealsWoven}</div>
      <div>Marcador</div><div class="mono" style="text-align:right;">${stats.wins} \u2014 ${stats.rivalWins}</div>
    `;
    this.btnGameoverLobby.style.display = inPvpRoom ? "inline-block" : "none";
    this.setScreen("gameover");
  }
};

// src/platform.ts
var memoryStore = /* @__PURE__ */ new Map();
var STORAGE_KEY = "sombra_sellos_profile_v1";
function sanitizePlayerName(raw) {
  return raw.replace(/\s+/g, " ").trim().slice(0, 18);
}
function generateDefaultPlayerName() {
  const num = Math.floor(10 + Math.random() * 89);
  return `Guerrero ${num}`;
}
async function loadProfile() {
  try {
    let raw = null;
    if (window.pillowfort?.storage?.getItem) {
      raw = await Promise.race([
        window.pillowfort.storage.getItem(STORAGE_KEY),
        new Promise((resolve) => setTimeout(() => resolve(null), 500))
      ]);
    } else {
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        raw = memoryStore.get(STORAGE_KEY) ?? null;
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      const cleanName = typeof parsed.playerName === "string" ? sanitizePlayerName(parsed.playerName) : "";
      return {
        wins: typeof parsed.wins === "number" ? parsed.wins : 0,
        matches: typeof parsed.matches === "number" ? parsed.matches : 0,
        playerName: cleanName || void 0
      };
    }
  } catch {
  }
  return { wins: 0, matches: 0 };
}
async function saveProfile(profile) {
  const serialized = JSON.stringify(profile);
  memoryStore.set(STORAGE_KEY, serialized);
  if (window.pillowfort?.storage?.setItem) {
    try {
      await window.pillowfort.storage.setItem(STORAGE_KEY, serialized);
      return;
    } catch {
    }
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
  }
}

// src/main.ts
var FIXED_DT = 1 / 60;
var GRAVITY = 24;
var MOVE_SPEED = 8.4;
var DASH_SPEED = 20.5;
var DASH_DURATION = 0.22;
var DASH_COOLDOWN = 1.8;
var JUMP_SPEED = 9.8;
var SPIRIT_REGEN_PER_SEC = 11.5;
var PLAYER_RADIUS = 0.55;
var ROUND_DURATION = 180;
function createFighterState(id, name, isLocal, spawn, yaw) {
  return {
    id,
    name,
    isLocal,
    pos: { ...spawn },
    vel: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: 0.14,
    hp: 100,
    maxHp: 100,
    spirit: 100,
    maxSpirit: 100,
    grounded: true,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: { x: 0, y: 0, z: -1 },
    shieldTimer: 0,
    slowTimer: 0,
    stunTimer: 0,
    castAnimTimer: 0,
    castElement: null,
    hitFlash: 0,
    alive: true,
    sealQueue: []
  };
}
var SombraSellosGame = class {
  canvas;
  renderer;
  scene;
  camera;
  timer = new THREE4.Timer();
  accumulator = 0;
  rapierWorld;
  arena;
  vfx;
  audio;
  ui;
  ai = new MartialAiController();
  roomSession = null;
  screen = "title";
  mode = "ai";
  paused = false;
  roundTime = ROUND_DURATION;
  titleOrbitAngle = 0.35;
  netSyncAccum = 0;
  shakeTime = 0;
  shakeIntensity = 0;
  defaultPlayerName = generateDefaultPlayerName();
  playerName = "";
  player;
  rival;
  playerVis;
  rivalVis;
  stats = {
    damageDealt: 0,
    techniquesCast: 0,
    sealsWoven: 0,
    wins: 0,
    rivalWins: 0
  };
  // Input state
  keys = /* @__PURE__ */ new Set();
  pointerLocked = false;
  pointerLockIgnoreUntil = 0;
  pointerLockSkipEvents = 0;
  mouseDragging = false;
  lastMouseX = 0;
  lastMouseY = 0;
  gamepadStickArmed = /* @__PURE__ */ new Map();
  camYaw = Math.PI;
  // Facing -Z (north toward rival & temple archway)
  camPitch = 0.24;
  camPosSmooth = new THREE4.Vector3(0, 4.2, 20.5);
  camLookSmooth = new THREE4.Vector3(0, 1.5, 0);
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new THREE4.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE4.SRGBColorSpace;
    this.renderer.toneMapping = THREE4.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE4.PCFShadowMap;
    this.scene = new THREE4.Scene();
    this.scene.background = new THREE4.Color(2038827);
    this.scene.fog = new THREE4.FogExp2(2630452, 0.0115);
    this.camera = new THREE4.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 220);
    const hemi = new THREE4.HemisphereLight(16769470, 3160921, 1.55);
    this.scene.add(hemi);
    const sun = new THREE4.DirectionalLight(16765084, 2.9);
    sun.position.set(22, 34, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.bias = -5e-4;
    this.scene.add(sun);
    const rim = new THREE4.DirectionalLight(8169448, 0.85);
    rim.position.set(-20, 16, -24);
    this.scene.add(rim);
    this.vfx = new VfxManager(this.scene);
    this.audio = new AudioManager();
    this.player = createFighterState("local", this.getDisplayName(), true, { x: 0, y: 0, z: 13.5 }, Math.PI);
    this.rival = createFighterState("rival", "Rival (IA)", false, { x: 0, y: 0, z: -13.5 }, 0);
    this.ui = new GameUi({
      onStartAi: () => {
        this.audio.unlockAndStartBgm();
        this.startAiMatch();
      },
      onCreateRoom: () => {
        this.audio.unlockAndStartBgm();
        this.createPrivateRoom();
      },
      onJoinRoom: (code) => {
        this.audio.unlockAndStartBgm();
        this.joinPrivateRoom(code);
      },
      onPlayerNameChange: (rawName) => {
        this.setPlayerName(rawName);
      },
      onToggleReady: () => {
        this.audio.unlockAndStartBgm();
        if (this.roomSession) {
          this.roomSession.toggleReady();
          this.refreshLobbyUi();
        }
      },
      onStartRoomMatch: () => {
        this.audio.unlockAndStartBgm();
        if (this.roomSession) {
          this.roomSession.startMatch();
        }
      },
      onReturnToLobby: () => {
        if (this.roomSession) {
          this.roomSession.returnToLobby();
          this.setScreen("lobby");
          this.refreshLobbyUi();
        } else {
          this.setScreen("title");
        }
      },
      onLobbyBack: () => {
        this.leaveRoom();
        this.setScreen("title");
      },
      onCopyCode: () => {
        if (this.roomSession) {
          this.copyText(this.roomSession.roomCode);
          this.ui.setCopyFeedback();
        }
      },
      onToggleMute: () => this.audio.toggleMute(),
      onExitToMenu: () => {
        this.leaveRoom();
        this.exitPointerLock();
        this.setScreen("title");
      },
      onRematch: () => {
        if (this.roomSession?.connected) {
          this.roomSession.send({ type: "rematch" });
        }
        this.resetRound();
        this.setScreen("playing");
      },
      onSealClick: (id) => {
        if (this.screen === "playing") {
          this.audio.unlockAndStartBgm();
          this.queueSeal(id);
        }
      }
    });
    this.ui.setPlayerNameInputs(this.defaultPlayerName);
    this.bindEvents();
    this.registerWindowHandle();
  }
  async init() {
    await RAPIER.init();
    this.rapierWorld = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
    const [arenaData] = await Promise.all([
      buildRuinsArena(this.scene, RAPIER, this.rapierWorld),
      preloadMonkModel(),
      loadProfile().then((p) => {
        this.stats.wins = p.wins;
        if (p.playerName) {
          this.playerName = p.playerName;
          this.player.name = this.getDisplayName();
          this.ui.setPlayerNameInputs(this.playerName);
        }
      })
    ]);
    this.arena = arenaData;
    this.playerVis = createFighterVisual(this.scene, true);
    this.rivalVis = createFighterVisual(this.scene, false);
    updateFighterVisual(this.playerVis, this.player, this.camera, 0);
    updateFighterVisual(this.rivalVis, this.rival, this.camera, 0);
    this.setScreen("title");
    this.syncWindowState();
    this.animate(0);
  }
  bindEvents() {
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
    });
    window.addEventListener("keydown", (e) => {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.code === "Tab" || e.code === "KeyH") {
        if (this.screen === "playing") {
          e.preventDefault();
          const open = this.ui.toggleGuide();
          if (open) this.exitPointerLock();
        }
        return;
      }
      if (this.screen !== "playing" || this.ui.isGuideOpen()) return;
      this.audio.unlockAndStartBgm();
      this.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        if (this.player.grounded && this.player.alive && this.player.stunTimer <= 0) {
          this.player.vel.y = JUMP_SPEED;
          this.player.grounded = false;
        }
      } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        this.triggerDash(this.player);
      } else if (e.code.startsWith("Digit")) {
        const n = Number(e.code.replace("Digit", ""));
        if (n >= 1 && n <= 6) {
          this.queueSeal(n);
        }
      } else if (e.code === "KeyE" || e.code === "Enter") {
        this.tryCastQueuedSeal();
      } else if (e.code === "KeyQ" || e.code === "Backspace") {
        if (this.player.sealQueue.length > 0) {
          this.player.sealQueue = [];
          this.audio.play("cancel");
        }
      } else if (e.code === "KeyM") {
        this.audio.toggleMute();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.canvas.addEventListener("mousedown", (e) => {
      if (this.screen !== "playing" || this.ui.isGuideOpen()) return;
      this.audio.unlockAndStartBgm();
      if (e.button === 2) {
        this.tryCastQueuedSeal();
      } else if (e.button === 0) {
        this.mouseDragging = !this.pointerLocked;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        if (!this.pointerLocked && this.canvas.requestPointerLock) {
          try {
            const p = this.canvas.requestPointerLock();
            if (p && typeof p.catch === "function") p.catch(() => {
            });
          } catch {
          }
        }
      }
    });
    window.addEventListener("mouseup", () => {
      this.mouseDragging = false;
    });
    window.addEventListener("blur", () => {
      this.mouseDragging = false;
      this.keys.clear();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.mouseDragging = false;
        this.keys.clear();
      }
    });
    window.addEventListener("mousemove", (e) => {
      if (this.screen !== "playing" || this.ui.isGuideOpen()) return;
      const isLocked = this.pointerLocked && document.pointerLockElement === this.canvas;
      if (isLocked) {
        if (this.pointerLockSkipEvents > 0 || performance.now() < this.pointerLockIgnoreUntil) {
          if (this.pointerLockSkipEvents > 0) this.pointerLockSkipEvents -= 1;
          return;
        }
        const rawX = e.movementX;
        const rawY = e.movementY;
        if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
        if (Math.abs(rawX) > 250 || Math.abs(rawY) > 250) return;
        const mx = THREE4.MathUtils.clamp(rawX, -120, 120);
        const my = THREE4.MathUtils.clamp(rawY, -120, 120);
        this.camYaw -= mx * 28e-4;
        this.camPitch = THREE4.MathUtils.clamp(this.camPitch + my * 24e-4, -0.22, 0.72);
      } else if (this.mouseDragging) {
        if ((e.buttons & 1) === 0) {
          this.mouseDragging = false;
          return;
        }
        const dx = THREE4.MathUtils.clamp(e.clientX - this.lastMouseX, -120, 120);
        const dy = THREE4.MathUtils.clamp(e.clientY - this.lastMouseY, -120, 120);
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.camYaw -= dx * 45e-4;
        this.camPitch = THREE4.MathUtils.clamp(this.camPitch + dy * 38e-4, -0.22, 0.72);
      }
    });
    document.addEventListener("pointerlockchange", () => {
      const nowLocked = document.pointerLockElement === this.canvas;
      if (nowLocked && !this.pointerLocked) {
        this.pointerLockIgnoreUntil = performance.now() + 80;
        this.pointerLockSkipEvents = 2;
      }
      this.pointerLocked = nowLocked;
      this.mouseDragging = false;
    });
  }
  exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
      }
    }
    this.pointerLocked = false;
    this.mouseDragging = false;
  }
  copyText(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {
      });
    }
  }
  setScreen(s) {
    this.screen = s;
    this.ui.setScreen(s);
    this.syncWindowState();
  }
  getDisplayName() {
    const clean = sanitizePlayerName(this.playerName);
    return clean || this.defaultPlayerName;
  }
  setPlayerName(rawName) {
    this.playerName = sanitizePlayerName(rawName);
    const display = this.getDisplayName();
    this.player.name = display;
    if (this.roomSession) {
      this.roomSession.setPlayerName(display);
      this.refreshLobbyUi();
    }
    saveProfile({
      wins: this.stats.wins,
      matches: this.stats.wins + this.stats.rivalWins,
      playerName: this.playerName || void 0
    }).catch(() => {
    });
    this.syncWindowState();
  }
  getLobbySnapshot() {
    if (!this.roomSession) return null;
    return {
      roomCode: this.roomSession.roomCode,
      isHost: this.roomSession.role === "host",
      localId: this.roomSession.peerId,
      members: this.roomSession.getMembers(),
      canStart: this.roomSession.canStartMatch()
    };
  }
  refreshLobbyUi() {
    const snap = this.getLobbySnapshot();
    if (snap) {
      this.ui.updateLobby(snap);
    }
    this.syncWindowState();
  }
  startAiMatch() {
    this.leaveRoom();
    this.mode = "ai";
    this.rival.name = "Rival (IA)";
    this.resetRound();
    this.setScreen("playing");
    this.ui.showCallout("\xA1DUELO INICIADO \u2014 TEJE TUS SELLOS!", "#f8d483");
  }
  createPrivateRoom() {
    this.leaveRoom();
    const code = generateRoomCode(5);
    this.mode = "pvp_host";
    this.setupRoomSession(code, "host");
    this.setScreen("lobby");
    this.refreshLobbyUi();
    return code;
  }
  joinPrivateRoom(code) {
    this.leaveRoom();
    const clean = code.trim().toUpperCase();
    this.mode = "pvp_guest";
    this.setupRoomSession(clean, "guest");
    this.setScreen("lobby");
    this.refreshLobbyUi();
  }
  setupRoomSession(code, role) {
    this.roomSession = new PrivateRoomSession(code, role, this.getDisplayName(), {
      onMembersChanged: () => {
        if (this.screen === "lobby") {
          this.refreshLobbyUi();
        } else {
          this.syncWindowState();
        }
      },
      onMatchStart: (members) => {
        const localId = this.roomSession?.peerId;
        const rivalMember = members.find((m) => m.id !== localId);
        this.rival.name = rivalMember?.name || (role === "host" ? "Rival (Invitado)" : "Rival (Anfitri\xF3n)");
        this.resetRound();
        this.setScreen("playing");
        this.ui.showCallout(`\xA1DUELO PVP INICIADO \u2014 SALA ${code}!`, "#34d399");
      },
      onReturnToLobby: () => {
        this.exitPointerLock();
        this.setScreen("lobby");
        this.refreshLobbyUi();
      },
      onPeerDisconnected: (_memberId, remaining) => {
        if (this.screen === "lobby") {
          this.refreshLobbyUi();
        } else if (this.screen === "playing" && remaining.length < 2) {
          this.ui.showCallout("Rival desconectado \u2014 IA toma el control", "#fbbf24");
          this.mode = "ai";
          this.rival.name = "Rival (IA)";
        }
      },
      onRemoteState: (data) => {
        this.rival.pos.x += (data.pos.x - this.rival.pos.x) * 0.45;
        this.rival.pos.y += (data.pos.y - this.rival.pos.y) * 0.45;
        this.rival.pos.z += (data.pos.z - this.rival.pos.z) * 0.45;
        this.rival.vel = { ...data.vel };
        this.rival.yaw = data.yaw;
        this.rival.hp = data.hp;
        this.rival.spirit = data.spirit;
        this.rival.sealQueue = [...data.seals];
        this.rival.shieldTimer = data.shieldTimer;
        this.rival.slowTimer = data.slowTimer;
        this.rival.dashTimer = data.dashTimer;
      },
      onRemoteCast: (data) => {
        const tech = TECHNIQUES.find((t) => t.id === data.techniqueId);
        if (tech) {
          this.executeTechnique(this.rival, tech, data.origin, data.dir, data.targetPos, false);
        }
      },
      onRemoteDamage: (data) => {
        this.applyDamage(this.player, data.amount, data.knockback, data.slow ?? 0, false);
      },
      onRemoteRematch: () => {
        this.resetRound();
        this.setScreen("playing");
      }
    });
  }
  leaveRoom() {
    if (this.roomSession) {
      this.roomSession.dispose();
      this.roomSession = null;
    }
  }
  resetRound() {
    this.vfx.clearAll();
    this.ai.reset();
    this.roundTime = ROUND_DURATION;
    const isGuest = this.mode === "pvp_guest";
    const localSpawn = isGuest ? { x: 0, y: 0, z: -13.5 } : { x: 0, y: 0, z: 13.5 };
    const rivalSpawn = isGuest ? { x: 0, y: 0, z: 13.5 } : { x: 0, y: 0, z: -13.5 };
    const localYaw = isGuest ? 0 : Math.PI;
    const rivalYaw = isGuest ? Math.PI : 0;
    this.player = createFighterState("local", this.getDisplayName(), true, localSpawn, localYaw);
    this.rival = createFighterState("rival", this.rival.name, false, rivalSpawn, rivalYaw);
    this.camYaw = localYaw;
    this.camPitch = 0.22;
    this.camPosSmooth.set(localSpawn.x, 4.2, localSpawn.z + (isGuest ? -6.5 : 6.5));
    this.camLookSmooth.set(0, 1.5, 0);
    this.mouseDragging = false;
    this.gamepadStickArmed.clear();
    this.keys.clear();
  }
  queueSeal(id) {
    if (!this.player.alive || this.player.stunTimer > 0) return;
    if (this.player.sealQueue.length >= 4) {
      this.player.sealQueue = [];
    }
    this.player.sealQueue.push(id);
    this.stats.sealsWoven += 1;
    this.audio.playSeal(id);
    triggerSealPoseVisual(this.playerVis, SEALS[id].color);
    this.vfx.spawnBurst(
      { x: this.player.pos.x, y: this.player.pos.y + 1.25, z: this.player.pos.z },
      SEALS[id].color,
      5,
      3.5,
      0.7,
      1.5
    );
  }
  tryCastQueuedSeal() {
    if (!this.player.alive || this.player.stunTimer > 0) return false;
    const tech = findExactTechnique(this.player.sealQueue);
    if (!tech) {
      if (this.player.sealQueue.length > 0) {
        this.audio.play("cancel");
        this.ui.showCallout("Secuencia inv\xE1lida \u2014 Consulta la Gu\xEDa [H]", "#fca5a5");
        this.player.sealQueue = [];
      }
      return false;
    }
    return this.castLocalTechnique(tech);
  }
  castLocalTechnique(tech) {
    if (this.player.spirit < tech.spiritCost) {
      this.audio.play("cancel");
      this.ui.showCallout("Esp\xEDritu insuficiente", "#7dd3fc");
      return false;
    }
    this.player.spirit -= tech.spiritCost;
    this.player.sealQueue = [];
    this.stats.techniquesCast += 1;
    const dir = new THREE4.Vector3(
      Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.65),
      -Math.sin(this.camPitch * 0.55) + 0.04,
      Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.65)
    ).normalize();
    this.player.yaw = Math.atan2(dir.x, dir.z);
    const origin = {
      x: this.player.pos.x + dir.x * 1.1,
      y: this.player.pos.y + 1.32,
      z: this.player.pos.z + dir.z * 1.1
    };
    const targetPos = {
      x: this.rival.pos.x,
      y: this.rival.pos.y,
      z: this.rival.pos.z
    };
    this.executeTechnique(this.player, tech, origin, { x: dir.x, y: dir.y, z: dir.z }, targetPos, true);
    if (this.roomSession?.connected) {
      this.roomSession.send({
        type: "cast",
        payload: {
          techniqueId: tech.id,
          origin,
          dir: { x: dir.x, y: dir.y, z: dir.z },
          targetPos
        }
      });
    }
    return true;
  }
  executeTechnique(caster, tech, origin, dir, targetPos, isLocalCaster) {
    caster.castAnimTimer = 0.42;
    caster.castElement = tech.element;
    this.audio.playCast(tech.element, tech.tier === "definitiva");
    if (isLocalCaster || tech.tier === "definitiva") {
      this.ui.showCallout(
        `${tech.tier === "definitiva" ? "\u2605 " : ""}${tech.name.toUpperCase()}`,
        ELEMENT_COLORS[tech.element]
      );
    }
    if (tech.tier === "definitiva") {
      this.addCameraShake(0.35, 0.35);
    }
    const opponent = caster.isLocal ? this.rival : this.player;
    switch (tech.id) {
      case "bola_ignea":
        this.vfx.spawnProjectile(caster.id, tech.id, "fuego", origin, dir, 26, 0.52, tech.damage, 9, false);
        break;
      case "onda_cortante":
        this.vfx.spawnProjectile(caster.id, tech.id, "agua", origin, dir, 21, 0.95, tech.damage, 15, false);
        break;
      case "muro_petreo": {
        const wallPos = {
          x: caster.pos.x + Math.sin(caster.yaw) * 2.5,
          y: 0,
          z: caster.pos.z + Math.cos(caster.yaw) * 2.5
        };
        this.vfx.spawnStoneWall(caster.id, wallPos, caster.yaw, this.arena.stoneMaterial);
        caster.shieldTimer = 2.4;
        break;
      }
      case "rafaga_veloz": {
        caster.dashTimer = 0.28;
        caster.dashDir = { x: dir.x, y: 0, z: dir.z };
        this.vfx.spawnAreaEffect(caster.id, tech.id, "aire", caster.pos, 4.6, tech.damage, 0.55);
        const dist = Math.hypot(opponent.pos.x - caster.pos.x, opponent.pos.z - caster.pos.z);
        if (dist <= 4.8 && isLocalCaster) {
          const nx = (opponent.pos.x - caster.pos.x) / (dist || 1);
          const nz = (opponent.pos.z - caster.pos.z) / (dist || 1);
          this.inflictDamageOnTarget(opponent, tech.damage, { x: nx * 16, y: 5, z: nz * 16 }, 0);
        }
        break;
      }
      case "tormenta_fuego": {
        const distToRival = Math.hypot(targetPos.x - caster.pos.x, targetPos.z - caster.pos.z);
        const castDist = Math.min(18, Math.max(5, distToRival));
        const stormPos = distToRival < 20 ? { x: targetPos.x, y: 0, z: targetPos.z } : { x: caster.pos.x + dir.x * castDist, y: 0, z: caster.pos.z + dir.z * castDist };
        this.vfx.spawnAreaEffect(caster.id, tech.id, "fuego", stormPos, 4.4, tech.damage, 1.5);
        break;
      }
      case "prision_acuatica": {
        const trapPos = { x: targetPos.x, y: 0, z: targetPos.z };
        this.vfx.spawnAreaEffect(caster.id, tech.id, "agua", trapPos, 4, tech.damage, 1.6);
        break;
      }
      case "terremoto_ruinas": {
        this.vfx.spawnAreaEffect(caster.id, tech.id, "tierra", caster.pos, 7.2, tech.damage, 1.35);
        break;
      }
      case "tifon_cortante": {
        this.vfx.spawnProjectile(caster.id, tech.id, "aire", origin, { x: dir.x, y: 0, z: dir.z }, 19, 1.45, tech.damage, 20, true);
        break;
      }
    }
  }
  triggerDash(f) {
    if (!f.alive || f.dashCooldown > 0 || f.stunTimer > 0) return;
    const moveDir = this.getLocalMoveVector();
    let dx = moveDir.x;
    let dz = moveDir.z;
    if (Math.hypot(dx, dz) < 0.1) {
      dx = Math.sin(this.camYaw);
      dz = Math.cos(this.camYaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    f.dashDir = { x: dx / len, y: 0, z: dz / len };
    f.dashTimer = DASH_DURATION;
    f.dashCooldown = DASH_COOLDOWN;
    this.audio.play("dash");
    this.vfx.spawnBurst({ x: f.pos.x, y: f.pos.y + 0.9, z: f.pos.z }, "#a5f3fc", 10, 5.5, 0.9, 2);
  }
  getStandardGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (pad && pad.connected && pad.mapping === "standard") {
        return pad;
      }
    }
    return null;
  }
  getGamepadArmedState(padIndex) {
    let state = this.gamepadStickArmed.get(padIndex);
    if (!state) {
      state = { left: false, right: false };
      this.gamepadStickArmed.set(padIndex, state);
    }
    return state;
  }
  updateGamepadCamera(dt) {
    const pad = this.getStandardGamepad();
    if (!pad || pad.axes.length < 4) return;
    const rawRx = pad.axes[2] ?? 0;
    const rawRy = pad.axes[3] ?? 0;
    if (!Number.isFinite(rawRx) || !Number.isFinite(rawRy)) return;
    const mag = Math.hypot(rawRx, rawRy);
    const armed = this.getGamepadArmedState(pad.index);
    if (!armed.right) {
      if (mag < 0.2) armed.right = true;
      return;
    }
    const deadzone = 0.25;
    if (mag <= deadzone) return;
    const scale = (mag - deadzone) / (1 - deadzone);
    const rx = rawRx / mag * scale;
    const ry = rawRy / mag * scale;
    this.camYaw -= rx * 2.2 * dt;
    this.camPitch = THREE4.MathUtils.clamp(this.camPitch + ry * 1.5 * dt, -0.22, 0.72);
  }
  getLocalMoveVector() {
    let fwd = 0;
    let right = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) fwd += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) fwd -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) right += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) right -= 1;
    const pad = this.getStandardGamepad();
    if (pad && pad.axes.length >= 2) {
      const rawLx = pad.axes[0] ?? 0;
      const rawLy = pad.axes[1] ?? 0;
      if (Number.isFinite(rawLx) && Number.isFinite(rawLy)) {
        const mag = Math.hypot(rawLx, rawLy);
        const armed = this.getGamepadArmedState(pad.index);
        if (!armed.left) {
          if (mag < 0.2) armed.left = true;
        } else if (mag > 0.25) {
          const scale = (mag - 0.25) / 0.75;
          right += rawLx / mag * scale;
          fwd -= rawLy / mag * scale;
        }
      }
    }
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const mx = sinY * fwd - cosY * right;
    const mz = cosY * fwd + sinY * right;
    const len = Math.hypot(mx, mz);
    if (len > 1) return { x: mx / len, y: 0, z: mz / len };
    return { x: mx, y: 0, z: mz };
  }
  getAllObstacles() {
    const list = [...this.arena.obstacles];
    for (const b of this.vfx.barriers) {
      list.push(b.obstacle);
    }
    return list;
  }
  stepFighterPhysics(f, moveX, moveZ, dt) {
    f.spirit = Math.min(f.maxSpirit, f.spirit + SPIRIT_REGEN_PER_SEC * dt);
    if (f.dashTimer > 0) f.dashTimer = Math.max(0, f.dashTimer - dt);
    if (f.dashCooldown > 0) f.dashCooldown = Math.max(0, f.dashCooldown - dt);
    if (f.shieldTimer > 0) f.shieldTimer = Math.max(0, f.shieldTimer - dt);
    if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
    if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.castAnimTimer > 0) f.castAnimTimer = Math.max(0, f.castAnimTimer - dt);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
    const speedMult = f.slowTimer > 0 ? 0.42 : 1;
    if (f.dashTimer > 0) {
      f.vel.x = f.dashDir.x * DASH_SPEED;
      f.vel.z = f.dashDir.z * DASH_SPEED;
    } else if (f.stunTimer <= 0 && f.alive) {
      const targetVx = moveX * MOVE_SPEED * speedMult;
      const targetVz = moveZ * MOVE_SPEED * speedMult;
      const blend = f.grounded ? Math.min(1, dt * 14) : Math.min(1, dt * 4.5);
      f.vel.x += (targetVx - f.vel.x) * blend;
      f.vel.z += (targetVz - f.vel.z) * blend;
      if (f.isLocal && Math.hypot(moveX, moveZ) > 0.15 && f.castAnimTimer <= 0) {
        const desiredYaw = Math.atan2(moveX, moveZ);
        let diff = desiredYaw - f.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.yaw += diff * Math.min(1, dt * 12);
      }
    } else {
      f.vel.x *= Math.max(0, 1 - dt * 6);
      f.vel.z *= Math.max(0, 1 - dt * 6);
    }
    f.vel.y -= GRAVITY * dt;
    f.pos.x += f.vel.x * dt;
    f.pos.y += f.vel.y * dt;
    f.pos.z += f.vel.z * dt;
    if (f.pos.y <= 0) {
      f.pos.y = 0;
      f.vel.y = 0;
      f.grounded = true;
    }
    const obstacles = this.getAllObstacles();
    for (const ob of obstacles) {
      if (f.pos.y > ob.maxY) continue;
      const closestX = THREE4.MathUtils.clamp(f.pos.x, ob.minX, ob.maxX);
      const closestZ = THREE4.MathUtils.clamp(f.pos.z, ob.minZ, ob.maxZ);
      const dx = f.pos.x - closestX;
      const dz = f.pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        const dist = Math.sqrt(distSq) || 1e-4;
        const push = PLAYER_RADIUS - dist;
        f.pos.x += dx / dist * push;
        f.pos.z += dz / dist * push;
      }
    }
    const r = Math.hypot(f.pos.x, f.pos.z);
    const maxR = this.arena.radius - 1.2;
    if (r > maxR) {
      f.pos.x = f.pos.x / r * maxR;
      f.pos.z = f.pos.z / r * maxR;
    }
  }
  inflictDamageOnTarget(target, rawDamage, knockback, slowDuration) {
    if (this.mode !== "ai" && !target.isLocal && this.roomSession?.connected) {
      this.roomSession.send({
        type: "hit",
        payload: { amount: rawDamage, knockback, slow: slowDuration }
      });
    }
    this.applyDamage(target, rawDamage, knockback, slowDuration, true);
  }
  applyDamage(target, rawDamage, knockback, slowDuration, trackLocalStat) {
    if (!target.alive) return;
    if (target.dashTimer > 0.08 && rawDamage < 30) {
      this.vfx.spawnBurst({ x: target.pos.x, y: target.pos.y + 1.1, z: target.pos.z }, "#a5f3fc", 8, 5, 0.8, 2);
      return;
    }
    let dmg = rawDamage;
    if (target.shieldTimer > 0) {
      dmg = Math.round(rawDamage * 0.35);
      this.audio.play("shield");
    } else {
      this.audio.play("hit");
    }
    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 0.22;
    target.vel.x += knockback.x;
    target.vel.y += Math.max(knockback.y, 2.5);
    target.vel.z += knockback.z;
    if (slowDuration > 0) {
      target.slowTimer = Math.max(target.slowTimer, slowDuration);
    }
    if (trackLocalStat && !target.isLocal) {
      this.stats.damageDealt += dmg;
    }
    if (target.isLocal) {
      this.addCameraShake(0.24, 0.22);
    }
    this.vfx.spawnBurst({ x: target.pos.x, y: target.pos.y + 1.2, z: target.pos.z }, "#fb923c", 12, 6.5, 1, 8);
    if (target.hp <= 0) {
      target.alive = false;
      this.finishMatch(!target.isLocal);
    }
  }
  finishMatch(playerWon) {
    if (this.screen === "gameover") return;
    if (playerWon) {
      this.stats.wins += 1;
      this.audio.play("victory");
    } else {
      this.stats.rivalWins += 1;
      this.audio.play("defeat");
    }
    saveProfile({
      wins: this.stats.wins,
      matches: this.stats.wins + this.stats.rivalWins,
      playerName: this.playerName || void 0
    }).catch(() => {
    });
    this.exitPointerLock();
    this.ui.showGameOver(playerWon, this.stats, Boolean(this.roomSession));
    this.screen = "gameover";
    this.syncWindowState();
  }
  addCameraShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }
  stepSimulation(dt) {
    const nowSec = performance.now() * 4e-3;
    for (let i = 0; i < this.arena.brazierFlames.length; i++) {
      const f = this.arena.brazierFlames[i];
      const s = 0.85 + Math.sin(nowSec * 2.1 + i * 1.4) * 0.22;
      f.scale.set(s, s * 1.35, s);
      f.rotation.y += dt * 2.5;
    }
    if (this.screen !== "playing" || this.paused) {
      this.titleOrbitAngle += dt * 0.16;
      return;
    }
    this.roundTime = Math.max(0, this.roundTime - dt);
    if (this.roundTime <= 0) {
      this.finishMatch(this.player.hp >= this.rival.hp);
      return;
    }
    this.rapierWorld.step();
    this.updateGamepadCamera(dt);
    const move = this.getLocalMoveVector();
    this.stepFighterPhysics(this.player, move.x, move.z, dt);
    if (this.mode === "ai") {
      const aiAct = this.ai.update(this.rival, this.player, dt, (sealNum) => {
        const s = SEALS[sealNum];
        if (s) triggerSealPoseVisual(this.rivalVis, s.color);
      });
      if (aiAct.dash) {
        const dlen = Math.hypot(aiAct.moveX, aiAct.moveZ) || 1;
        this.rival.dashDir = { x: aiAct.moveX / dlen, y: 0, z: aiAct.moveZ / dlen };
        this.rival.dashTimer = DASH_DURATION;
        this.rival.dashCooldown = DASH_COOLDOWN + 0.4;
      }
      if (aiAct.castTechnique) {
        this.rival.spirit -= aiAct.castTechnique.spiritCost;
        const dx = this.player.pos.x - this.rival.pos.x;
        const dz = this.player.pos.z - this.rival.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        const dir = { x: dx / dist, y: 0.02, z: dz / dist };
        const origin = {
          x: this.rival.pos.x + dir.x * 1.1,
          y: this.rival.pos.y + 1.3,
          z: this.rival.pos.z + dir.z * 1.1
        };
        this.executeTechnique(this.rival, aiAct.castTechnique, origin, dir, this.player.pos, false);
      }
      this.stepFighterPhysics(this.rival, aiAct.moveX, aiAct.moveZ, dt);
    } else {
      if (this.rival.castAnimTimer > 0) this.rival.castAnimTimer = Math.max(0, this.rival.castAnimTimer - dt);
      if (this.rival.hitFlash > 0) this.rival.hitFlash = Math.max(0, this.rival.hitFlash - dt);
      this.netSyncAccum += dt;
      if (this.netSyncAccum >= 0.04 && this.roomSession?.connected) {
        this.netSyncAccum = 0;
        this.roomSession.send({
          type: "state",
          payload: {
            pos: this.player.pos,
            vel: this.player.vel,
            yaw: this.player.yaw,
            hp: this.player.hp,
            spirit: this.player.spirit,
            seals: this.player.sealQueue,
            shieldTimer: this.player.shieldTimer,
            slowTimer: this.player.slowTimer,
            dashTimer: this.player.dashTimer
          }
        });
      }
    }
    const obstacles = this.getAllObstacles();
    for (let i = this.vfx.projectiles.length - 1; i >= 0; i--) {
      const p = this.vfx.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * (p.isUltimate ? 14 : 6);
      if (Math.random() < 0.45) {
        this.vfx.spawnBurst(
          { x: p.pos.x, y: p.pos.y, z: p.pos.z },
          ELEMENT_COLORS[p.element],
          1,
          2.2,
          0.65,
          0.8
        );
      }
      let hit = p.life <= 0 || p.pos.y < 0.1 || Math.hypot(p.pos.x, p.pos.z) > this.arena.radius + 2;
      if (!hit && !p.isUltimate) {
        for (const ob of obstacles) {
          if (p.pos.x + p.radius > ob.minX && p.pos.x - p.radius < ob.maxX && p.pos.y + p.radius > ob.minY && p.pos.y - p.radius < ob.maxY && p.pos.z + p.radius > ob.minZ && p.pos.z - p.radius < ob.maxZ) {
            hit = true;
            this.audio.play("shield");
            break;
          }
        }
      }
      if (!hit) {
        const target = p.ownerId === this.player.id ? this.rival : this.player;
        const dx = p.pos.x - target.pos.x;
        const dy = p.pos.y - (target.pos.y + 1.05);
        const dz = p.pos.z - target.pos.z;
        const hitDist = p.radius + 0.72;
        if (dx * dx + dy * dy + dz * dz <= hitDist * hitDist) {
          hit = true;
          const vlen = Math.hypot(p.vel.x, p.vel.z) || 1;
          const kb = {
            x: p.vel.x / vlen * p.knockback,
            y: p.isUltimate ? 7.5 : 3.5,
            z: p.vel.z / vlen * p.knockback
          };
          if (p.ownerId === this.player.id || this.mode === "ai") {
            this.inflictDamageOnTarget(target, p.damage, kb, 0);
          }
        }
      }
      if (hit) {
        this.vfx.spawnBurst({ x: p.pos.x, y: p.pos.y, z: p.pos.z }, ELEMENT_COLORS[p.element], 14, 7.5, 1.1, 6);
        this.scene.remove(p.mesh);
        this.vfx.projectiles.splice(i, 1);
      }
    }
    for (const a of this.vfx.areas) {
      if (!a.appliedHit && a.life < a.maxLife - 0.18 && a.techniqueId !== "rafaga_veloz") {
        a.appliedHit = true;
        const target = a.ownerId === this.player.id ? this.rival : this.player;
        const dist = Math.hypot(target.pos.x - a.pos.x, target.pos.z - a.pos.z);
        if (dist <= a.radius + 0.6) {
          const nx = (target.pos.x - a.pos.x) / (dist || 1);
          const nz = (target.pos.z - a.pos.z) / (dist || 1);
          const slow = a.techniqueId === "prision_acuatica" ? 2.4 : 0;
          const kb = { x: nx * 13, y: a.techniqueId === "terremoto_ruinas" ? 8.5 : 4.5, z: nz * 13 };
          if (a.ownerId === this.player.id || this.mode === "ai") {
            this.inflictDamageOnTarget(target, a.damage, kb, slow);
          }
        }
      }
    }
    this.vfx.update(dt);
    this.syncWindowState();
  }
  updateCamera(dt) {
    if (this.screen === "title" || this.screen === "lobby" || this.screen === "gameover") {
      const r = 21.5;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * r,
        9.2,
        Math.cos(this.titleOrbitAngle) * r
      );
      this.camera.lookAt(0, 1.8, 0);
      return;
    }
    const camDist = 6.2;
    const shoulderOffset = 0.72;
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const rightX = -cosY;
    const rightZ = sinY;
    const desiredPos = new THREE4.Vector3(
      this.player.pos.x - sinY * camDist * Math.cos(this.camPitch) + rightX * shoulderOffset,
      this.player.pos.y + 2.35 + Math.sin(this.camPitch) * camDist,
      this.player.pos.z - cosY * camDist * Math.cos(this.camPitch) + rightZ * shoulderOffset
    );
    desiredPos.y = Math.max(1, desiredPos.y);
    const desiredLook = new THREE4.Vector3(
      this.player.pos.x + sinY * 14,
      this.player.pos.y + 1.55 - Math.sin(this.camPitch) * 6.5,
      this.player.pos.z + cosY * 14
    );
    this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 14));
    this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 16));
    this.camera.position.copy(this.camPosSmooth);
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const s = this.shakeIntensity * (this.shakeTime / 0.35);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }
    this.camera.lookAt(this.camLookSmooth);
  }
  isCrosshairOnRival() {
    const toRival = new THREE4.Vector3(
      this.rival.pos.x - this.camera.position.x,
      this.rival.pos.y + 1.1 - this.camera.position.y,
      this.rival.pos.z - this.camera.position.z
    ).normalize();
    const camFwd = new THREE4.Vector3();
    this.camera.getWorldDirection(camFwd);
    return camFwd.dot(toRival) > 0.965;
  }
  animate = (time) => {
    requestAnimationFrame(this.animate);
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.accumulator += dt;
    while (this.accumulator >= FIXED_DT) {
      this.stepSimulation(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }
    updateFighterVisual(this.playerVis, this.player, this.camera, dt);
    updateFighterVisual(this.rivalVis, this.rival, this.camera, dt);
    this.updateCamera(dt);
    if (this.screen === "playing") {
      this.ui.updateHud(
        this.player,
        this.rival,
        this.mode,
        this.roomSession?.roomCode ?? null,
        this.roundTime,
        this.stats,
        this.pointerLocked,
        this.isCrosshairOnRival()
      );
    }
    this.renderer.render(this.scene, this.camera);
  };
  syncWindowState() {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen,
      mode: this.mode,
      score: Math.round(this.stats.damageDealt),
      lives: this.player.alive ? 1 : 0,
      roomCode: this.roomSession?.roomCode ?? null,
      playerName: this.getDisplayName(),
      lobby: this.getLobbySnapshot(),
      player: {
        x: Number(this.player.pos.x.toFixed(2)),
        y: Number(this.player.pos.y.toFixed(2)),
        z: Number(this.player.pos.z.toFixed(2)),
        hp: Math.round(this.player.hp),
        spirit: Math.round(this.player.spirit),
        seals: [...this.player.sealQueue]
      },
      rival: {
        x: Number(this.rival.pos.x.toFixed(2)),
        y: Number(this.rival.pos.y.toFixed(2)),
        z: Number(this.rival.pos.z.toFixed(2)),
        hp: Math.round(this.rival.hp)
      },
      stats: { ...this.stats }
    };
  }
  registerWindowHandle() {
    window.game = {
      state: {
        screen: this.screen,
        mode: this.mode,
        score: 0,
        lives: 1,
        roomCode: null,
        playerName: this.getDisplayName(),
        lobby: null,
        player: { x: 0, y: 0, z: 13.5, hp: 100, spirit: 100, seals: [] },
        rival: { x: 0, y: 0, z: -13.5, hp: 100 },
        stats: { ...this.stats }
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds / FIXED_DT));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(FIXED_DT);
        }
        updateFighterVisual(this.playerVis, this.player, this.camera, FIXED_DT);
        updateFighterVisual(this.rivalVis, this.rival, this.camera, FIXED_DT);
        this.updateCamera(FIXED_DT);
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startAiMatch: () => this.startAiMatch(),
      createPrivateRoom: () => this.createPrivateRoom(),
      joinPrivateRoom: (code) => this.joinPrivateRoom(code),
      castTechniqueById: (id) => {
        const tech = TECHNIQUES.find((t) => t.id === id);
        if (!tech) return false;
        return this.castLocalTechnique(tech);
      }
    };
  }
};
var game = new SombraSellosGame();
game.init().catch((err) => {
  console.error("Error iniciando Sombra y Sellos:", err);
});
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL3NlYWxzLnRzIiwgIi4uL3NyYy9hcmVuYS50cyIsICIuLi9zcmMvZmlnaHRlci50cyIsICIuLi9zcmMvdmZ4LnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvbXVsdGlwbGF5ZXIudHMiLCAiLi4vc3JjL2FpLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qIVxuICogIGhvd2xlci5qcyB2Mi4yLjRcbiAqICBob3dsZXJqcy5jb21cbiAqXG4gKiAgKGMpIDIwMTMtMjAyMCwgSmFtZXMgU2ltcHNvbiBvZiBHb2xkRmlyZSBTdHVkaW9zXG4gKiAgZ29sZGZpcmVzdHVkaW9zLmNvbVxuICpcbiAqICBNSVQgTGljZW5zZVxuICovXG5cbihmdW5jdGlvbigpIHtcblxuICAndXNlIHN0cmljdCc7XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgdGhlIGdsb2JhbCBjb250cm9sbGVyLiBBbGwgY29udGFpbmVkIG1ldGhvZHMgYW5kIHByb3BlcnRpZXMgYXBwbHlcbiAgICogdG8gYWxsIHNvdW5kcyB0aGF0IGFyZSBjdXJyZW50bHkgcGxheWluZyBvciB3aWxsIGJlIGluIHRoZSBmdXR1cmUuXG4gICAqL1xuICB2YXIgSG93bGVyR2xvYmFsID0gZnVuY3Rpb24oKSB7XG4gICAgdGhpcy5pbml0KCk7XG4gIH07XG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gQ3JlYXRlIGEgZ2xvYmFsIElEIGNvdW50ZXIuXG4gICAgICBzZWxmLl9jb3VudGVyID0gMTAwMDtcblxuICAgICAgLy8gUG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzLlxuICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wgPSBbXTtcbiAgICAgIHNlbGYuaHRtbDVQb29sU2l6ZSA9IDEwO1xuXG4gICAgICAvLyBJbnRlcm5hbCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fY29kZWNzID0ge307XG4gICAgICBzZWxmLl9ob3dscyA9IFtdO1xuICAgICAgc2VsZi5fbXV0ZWQgPSBmYWxzZTtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IDE7XG4gICAgICBzZWxmLl9jYW5QbGF5RXZlbnQgPSAnY2FucGxheXRocm91Z2gnO1xuICAgICAgc2VsZi5fbmF2aWdhdG9yID0gKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5uYXZpZ2F0b3IpID8gd2luZG93Lm5hdmlnYXRvciA6IG51bGw7XG5cbiAgICAgIC8vIFB1YmxpYyBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5tYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIHNlbGYubm9BdWRpbyA9IGZhbHNlO1xuICAgICAgc2VsZi51c2luZ1dlYkF1ZGlvID0gdHJ1ZTtcbiAgICAgIHNlbGYuYXV0b1N1c3BlbmQgPSB0cnVlO1xuICAgICAgc2VsZi5jdHggPSBudWxsO1xuXG4gICAgICAvLyBTZXQgdG8gZmFsc2UgdG8gZGlzYWJsZSB0aGUgYXV0byBhdWRpbyB1bmxvY2tlci5cbiAgICAgIHNlbGYuYXV0b1VubG9jayA9IHRydWU7XG5cbiAgICAgIC8vIFNldHVwIHRoZSB2YXJpb3VzIHN0YXRlIHZhbHVlcyBmb3IgZ2xvYmFsIHRyYWNraW5nLlxuICAgICAgc2VsZi5fc2V0dXAoKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIGdsb2JhbCB2b2x1bWUgZm9yIGFsbCBzb3VuZHMuXG4gICAgICogQHBhcmFtICB7RmxvYXR9IHZvbCBWb2x1bWUgZnJvbSAwLjAgdG8gMS4wLlxuICAgICAqIEByZXR1cm4ge0hvd2xlci9GbG9hdH0gICAgIFJldHVybnMgc2VsZiBvciBjdXJyZW50IHZvbHVtZS5cbiAgICAgKi9cbiAgICB2b2x1bWU6IGZ1bmN0aW9uKHZvbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcbiAgICAgIHZvbCA9IHBhcnNlRmxvYXQodm9sKTtcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIXNlbGYuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0eXBlb2Ygdm9sICE9PSAndW5kZWZpbmVkJyAmJiB2b2wgPj0gMCAmJiB2b2wgPD0gMSkge1xuICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG5cbiAgICAgICAgLy8gRG9uJ3QgdXBkYXRlIGFueSBvZiB0aGUgbm9kZXMgaWYgd2UgYXJlIG11dGVkLlxuICAgICAgICBpZiAoc2VsZi5fbXV0ZWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFdoZW4gdXNpbmcgV2ViIEF1ZGlvLCB3ZSBqdXN0IG5lZWQgdG8gYWRqdXN0IHRoZSBtYXN0ZXIgZ2Fpbi5cbiAgICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICAgIHNlbGYubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb29wIHRocm91Z2ggYW5kIGNoYW5nZSB2b2x1bWUgZm9yIGFsbCBIVE1MNSBhdWRpbyBub2Rlcy5cbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGFuZ2UgdGhlIHZvbHVtZXMuXG4gICAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS52b2x1bWUgPSBzb3VuZC5fdm9sdW1lICogdm9sO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmLl92b2x1bWU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBtdXRpbmcgYW5kIHVubXV0aW5nIGdsb2JhbGx5LlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIElzIG11dGVkIG9yIG5vdC5cbiAgICAgKi9cbiAgICBtdXRlOiBmdW5jdGlvbihtdXRlZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIXNlbGYuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG5cbiAgICAgIC8vIFdpdGggV2ViIEF1ZGlvLCB3ZSBqdXN0IG5lZWQgdG8gbXV0ZSB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHNlbGYubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKG11dGVkID8gMCA6IHNlbGYuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbmQgbXV0ZSBhbGwgSFRNTDUgQXVkaW8gbm9kZXMuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBtYXJrIHRoZSBhdWRpbyBub2RlIGFzIG11dGVkLlxuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLm11dGVkID0gKG11dGVkKSA/IHRydWUgOiBzb3VuZC5fbXV0ZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgc3RvcHBpbmcgYWxsIHNvdW5kcyBnbG9iYWxseS5cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgSG93bHMgYW5kIHN0b3AgdGhlbS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS5zdG9wKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBVbmxvYWQgYW5kIGRlc3Ryb3kgYWxsIGN1cnJlbnRseSBsb2FkZWQgSG93bCBvYmplY3RzLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICB1bmxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIHNlbGYuX2hvd2xzW2ldLnVubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmVhdGUgYSBuZXcgQXVkaW9Db250ZXh0IHRvIG1ha2Ugc3VyZSBpdCBpcyBmdWxseSByZXNldC5cbiAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8gJiYgc2VsZi5jdHggJiYgdHlwZW9mIHNlbGYuY3R4LmNsb3NlICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5jbG9zZSgpO1xuICAgICAgICBzZWxmLmN0eCA9IG51bGw7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBmb3IgY29kZWMgc3VwcG9ydCBvZiBzcGVjaWZpYyBleHRlbnNpb24uXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSBleHQgQXVkaW8gZmlsZSBleHRlbnRpb24uXG4gICAgICogQHJldHVybiB7Qm9vbGVhbn1cbiAgICAgKi9cbiAgICBjb2RlY3M6IGZ1bmN0aW9uKGV4dCkge1xuICAgICAgcmV0dXJuICh0aGlzIHx8IEhvd2xlcikuX2NvZGVjc1tleHQucmVwbGFjZSgvXngtLywgJycpXTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0dXAgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIEtlZXBzIHRyYWNrIG9mIHRoZSBzdXNwZW5kL3Jlc3VtZSBzdGF0ZSBvZiB0aGUgQXVkaW9Db250ZXh0LlxuICAgICAgc2VsZi5zdGF0ZSA9IHNlbGYuY3R4ID8gc2VsZi5jdHguc3RhdGUgfHwgJ3N1c3BlbmRlZCcgOiAnc3VzcGVuZGVkJztcblxuICAgICAgLy8gQXV0b21hdGljYWxseSBiZWdpbiB0aGUgMzAtc2Vjb25kIHN1c3BlbmQgcHJvY2Vzc1xuICAgICAgc2VsZi5fYXV0b1N1c3BlbmQoKTtcblxuICAgICAgLy8gQ2hlY2sgaWYgYXVkaW8gaXMgYXZhaWxhYmxlLlxuICAgICAgaWYgKCFzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgLy8gTm8gYXVkaW8gaXMgYXZhaWxhYmxlIG9uIHRoaXMgc3lzdGVtIGlmIG5vQXVkaW8gaXMgc2V0IHRvIHRydWUuXG4gICAgICAgIGlmICh0eXBlb2YgQXVkaW8gIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciB0ZXN0ID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZSBjYW5wbGF5dGhyb3VnaCBldmVudCBpcyBhdmFpbGFibGUuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHRlc3Qub25jYW5wbGF5dGhyb3VnaCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXknO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2goZSkge1xuICAgICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBUZXN0IHRvIG1ha2Ugc3VyZSBhdWRpbyBpc24ndCBkaXNhYmxlZCBpbiBJbnRlcm5ldCBFeHBsb3Jlci5cbiAgICAgIHRyeSB7XG4gICAgICAgIHZhciB0ZXN0ID0gbmV3IEF1ZGlvKCk7XG4gICAgICAgIGlmICh0ZXN0Lm11dGVkKSB7XG4gICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCAoZSkge31cblxuICAgICAgLy8gQ2hlY2sgZm9yIHN1cHBvcnRlZCBjb2RlY3MuXG4gICAgICBpZiAoIXNlbGYubm9BdWRpbykge1xuICAgICAgICBzZWxmLl9zZXR1cENvZGVjcygpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGJyb3dzZXIgc3VwcG9ydCBmb3IgdmFyaW91cyBjb2RlY3MgYW5kIGNhY2hlIHRoZSByZXN1bHRzLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfc2V0dXBDb2RlY3M6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcbiAgICAgIHZhciBhdWRpb1Rlc3QgPSBudWxsO1xuXG4gICAgICAvLyBNdXN0IHdyYXAgaW4gYSB0cnkvY2F0Y2ggYmVjYXVzZSBJRTExIGluIHNlcnZlciBtb2RlIHRocm93cyBhbiBlcnJvci5cbiAgICAgIHRyeSB7XG4gICAgICAgIGF1ZGlvVGVzdCA9ICh0eXBlb2YgQXVkaW8gIT09ICd1bmRlZmluZWQnKSA/IG5ldyBBdWRpbygpIDogbnVsbDtcbiAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgaWYgKCFhdWRpb1Rlc3QgfHwgdHlwZW9mIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgdmFyIG1wZWdUZXN0ID0gYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcGVnOycpLnJlcGxhY2UoL15ubyQvLCAnJyk7XG5cbiAgICAgIC8vIE9wZXJhIHZlcnNpb24gPDMzIGhhcyBtaXhlZCBNUDMgc3VwcG9ydCwgc28gd2UgbmVlZCB0byBjaGVjayBmb3IgYW5kIGJsb2NrIGl0LlxuICAgICAgdmFyIHVhID0gc2VsZi5fbmF2aWdhdG9yID8gc2VsZi5fbmF2aWdhdG9yLnVzZXJBZ2VudCA6ICcnO1xuICAgICAgdmFyIGNoZWNrT3BlcmEgPSB1YS5tYXRjaCgvT1BSXFwvKFxcZCspL2cpO1xuICAgICAgdmFyIGlzT2xkT3BlcmEgPSAoY2hlY2tPcGVyYSAmJiBwYXJzZUludChjaGVja09wZXJhWzBdLnNwbGl0KCcvJylbMV0sIDEwKSA8IDMzKTtcbiAgICAgIHZhciBjaGVja1NhZmFyaSA9IHVhLmluZGV4T2YoJ1NhZmFyaScpICE9PSAtMSAmJiB1YS5pbmRleE9mKCdDaHJvbWUnKSA9PT0gLTE7XG4gICAgICB2YXIgc2FmYXJpVmVyc2lvbiA9IHVhLm1hdGNoKC9WZXJzaW9uXFwvKC4qPykgLyk7XG4gICAgICB2YXIgaXNPbGRTYWZhcmkgPSAoY2hlY2tTYWZhcmkgJiYgc2FmYXJpVmVyc2lvbiAmJiBwYXJzZUludChzYWZhcmlWZXJzaW9uWzFdLCAxMCkgPCAxNSk7XG5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHtcbiAgICAgICAgbXAzOiAhISghaXNPbGRPcGVyYSAmJiAobXBlZ1Rlc3QgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDM7JykucmVwbGFjZSgvXm5vJC8sICcnKSkpLFxuICAgICAgICBtcGVnOiAhIW1wZWdUZXN0LFxuICAgICAgICBvcHVzOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJvcHVzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBvZ2c6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dhOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIHdhdjogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93YXY7IGNvZGVjcz1cIjFcIicpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGFhYzogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBjYWY6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LWNhZjsnKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGE6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGE7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGE7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG00YjogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW00YjsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL200YjsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbXA0OiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbXA0OycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXA0OycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3ZWJhOiAhISghaXNPbGRTYWZhcmkgJiYgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93ZWJtOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJykpLFxuICAgICAgICB3ZWJtOiAhISghaXNPbGRTYWZhcmkgJiYgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93ZWJtOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJykpLFxuICAgICAgICBkb2xieTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsgY29kZWNzPVwiZWMtM1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgZmxhYzogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LWZsYWM7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9mbGFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpXG4gICAgICB9O1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU29tZSBicm93c2Vycy9kZXZpY2VzIHdpbGwgb25seSBhbGxvdyBhdWRpbyB0byBiZSBwbGF5ZWQgYWZ0ZXIgYSB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIEF0dGVtcHQgdG8gYXV0b21hdGljYWxseSB1bmxvY2sgYXVkaW8gb24gdGhlIGZpcnN0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICogQ29uY2VwdCBmcm9tOiBodHRwOi8vcGF1bGJha2F1cy5jb20vdHV0b3JpYWxzL2h0bWw1L3dlYi1hdWRpby1vbi1pb3MvXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF91bmxvY2tBdWRpbzogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBPbmx5IHJ1biB0aGlzIGlmIFdlYiBBdWRpbyBpcyBzdXBwb3J0ZWQgYW5kIGl0IGhhc24ndCBhbHJlYWR5IGJlZW4gdW5sb2NrZWQuXG4gICAgICBpZiAoc2VsZi5fYXVkaW9VbmxvY2tlZCB8fCAhc2VsZi5jdHgpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9hdWRpb1VubG9ja2VkID0gZmFsc2U7XG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSBmYWxzZTtcblxuICAgICAgLy8gU29tZSBtb2JpbGUgZGV2aWNlcy9wbGF0Zm9ybXMgaGF2ZSBkaXN0b3J0aW9uIGlzc3VlcyB3aGVuIG9wZW5pbmcvY2xvc2luZyB0YWJzIGFuZC9vciB3ZWIgdmlld3MuXG4gICAgICAvLyBCdWdzIGluIHRoZSBicm93c2VyIChlc3BlY2lhbGx5IE1vYmlsZSBTYWZhcmkpIGNhbiBjYXVzZSB0aGUgc2FtcGxlUmF0ZSB0byBjaGFuZ2UgZnJvbSA0NDEwMCB0byA0ODAwMC5cbiAgICAgIC8vIEJ5IGNhbGxpbmcgSG93bGVyLnVubG9hZCgpLCB3ZSBjcmVhdGUgYSBuZXcgQXVkaW9Db250ZXh0IHdpdGggdGhlIGNvcnJlY3Qgc2FtcGxlUmF0ZS5cbiAgICAgIGlmICghc2VsZi5fbW9iaWxlVW5sb2FkZWQgJiYgc2VsZi5jdHguc2FtcGxlUmF0ZSAhPT0gNDQxMDApIHtcbiAgICAgICAgc2VsZi5fbW9iaWxlVW5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLnVubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTY3JhdGNoIGJ1ZmZlciBmb3IgZW5hYmxpbmcgaU9TIHRvIGRpc3Bvc2Ugb2Ygd2ViIGF1ZGlvIGJ1ZmZlcnMgY29ycmVjdGx5LCBhcyBwZXI6XG4gICAgICAvLyBodHRwOi8vc3RhY2tvdmVyZmxvdy5jb20vcXVlc3Rpb25zLzI0MTE5Njg0XG4gICAgICBzZWxmLl9zY3JhdGNoQnVmZmVyID0gc2VsZi5jdHguY3JlYXRlQnVmZmVyKDEsIDEsIDIyMDUwKTtcblxuICAgICAgLy8gQ2FsbCB0aGlzIG1ldGhvZCBvbiB0b3VjaCBzdGFydCB0byBjcmVhdGUgYW5kIHBsYXkgYSBidWZmZXIsXG4gICAgICAvLyB0aGVuIGNoZWNrIGlmIHRoZSBhdWRpbyBhY3R1YWxseSBwbGF5ZWQgdG8gZGV0ZXJtaW5lIGlmXG4gICAgICAvLyBhdWRpbyBoYXMgbm93IGJlZW4gdW5sb2NrZWQgb24gaU9TLCBBbmRyb2lkLCBldGMuXG4gICAgICB2YXIgdW5sb2NrID0gZnVuY3Rpb24oZSkge1xuICAgICAgICAvLyBDcmVhdGUgYSBwb29sIG9mIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdHMgdGhhdCBjYW5cbiAgICAgICAgLy8gYmUgdXNlZCBmb3IgcGxheWluZyBzb3VuZHMgd2l0aG91dCB1c2VyIGludGVyYWN0aW9uLiBIVE1MNVxuICAgICAgICAvLyBBdWRpbyBvYmplY3RzIG11c3QgYmUgaW5kaXZpZHVhbGx5IHVubG9ja2VkLCBhcyBvcHBvc2VkXG4gICAgICAgIC8vIHRvIHRoZSBXZWJBdWRpbyBBUEkgd2hpY2ggb25seSBuZWVkcyBhIHNpbmdsZSBhY3RpdmF0aW9uLlxuICAgICAgICAvLyBUaGlzIG11c3Qgb2NjdXIgYmVmb3JlIFdlYkF1ZGlvIHNldHVwIG9yIHRoZSBzb3VyY2Uub25lbmRlZFxuICAgICAgICAvLyBldmVudCB3aWxsIG5vdCBmaXJlLlxuICAgICAgICB3aGlsZSAoc2VsZi5faHRtbDVBdWRpb1Bvb2wubGVuZ3RoIDwgc2VsZi5odG1sNVBvb2xTaXplKSB7XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBhdWRpb05vZGUgPSBuZXcgQXVkaW8oKTtcblxuICAgICAgICAgICAgLy8gTWFyayB0aGlzIEF1ZGlvIG9iamVjdCBhcyB1bmxvY2tlZCB0byBlbnN1cmUgaXQgY2FuIGdldCByZXR1cm5lZFxuICAgICAgICAgICAgLy8gdG8gdGhlIHVubG9ja2VkIHBvb2wgd2hlbiByZWxlYXNlZC5cbiAgICAgICAgICAgIGF1ZGlvTm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgICAvLyBBZGQgdGhlIGF1ZGlvIG5vZGUgdG8gdGhlIHBvb2wuXG4gICAgICAgICAgICBzZWxmLl9yZWxlYXNlSHRtbDVBdWRpbyhhdWRpb05vZGUpO1xuICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb29wIHRocm91Z2ggYW55IGFzc2lnbmVkIGF1ZGlvIG5vZGVzIGFuZCB1bmxvY2sgdGhlbS5cbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCB1bmxvY2sgdGhlIGF1ZGlvIG5vZGVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbm9kZS5fdW5sb2NrZWQpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmxvYWQoKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZpeCBBbmRyb2lkIGNhbiBub3QgcGxheSBpbiBzdXNwZW5kIHN0YXRlLlxuICAgICAgICBzZWxmLl9hdXRvUmVzdW1lKCk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGFuIGVtcHR5IGJ1ZmZlci5cbiAgICAgICAgdmFyIHNvdXJjZSA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gc2VsZi5fc2NyYXRjaEJ1ZmZlcjtcbiAgICAgICAgc291cmNlLmNvbm5lY3Qoc2VsZi5jdHguZGVzdGluYXRpb24pO1xuXG4gICAgICAgIC8vIFBsYXkgdGhlIGVtcHR5IGJ1ZmZlci5cbiAgICAgICAgaWYgKHR5cGVvZiBzb3VyY2Uuc3RhcnQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc291cmNlLm5vdGVPbigwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzb3VyY2Uuc3RhcnQoMCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDYWxsaW5nIHJlc3VtZSgpIG9uIGEgc3RhY2sgaW5pdGlhdGVkIGJ5IHVzZXIgZ2VzdHVyZSBpcyB3aGF0IGFjdHVhbGx5IHVubG9ja3MgdGhlIGF1ZGlvIG9uIEFuZHJvaWQgQ2hyb21lID49IDU1LlxuICAgICAgICBpZiAodHlwZW9mIHNlbGYuY3R4LnJlc3VtZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgIHNlbGYuY3R4LnJlc3VtZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0dXAgYSB0aW1lb3V0IHRvIGNoZWNrIHRoYXQgd2UgYXJlIHVubG9ja2VkIG9uIHRoZSBuZXh0IGV2ZW50IGxvb3AuXG4gICAgICAgIHNvdXJjZS5vbmVuZGVkID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc291cmNlLmRpc2Nvbm5lY3QoMCk7XG5cbiAgICAgICAgICAvLyBVcGRhdGUgdGhlIHVubG9ja2VkIHN0YXRlIGFuZCBwcmV2ZW50IHRoaXMgY2hlY2sgZnJvbSBoYXBwZW5pbmcgYWdhaW4uXG4gICAgICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgdGhlIHRvdWNoIHN0YXJ0IGxpc3RlbmVyLlxuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdjbGljaycsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9jaywgdHJ1ZSk7XG5cbiAgICAgICAgICAvLyBMZXQgYWxsIHNvdW5kcyBrbm93IHRoYXQgYXVkaW8gaGFzIGJlZW4gdW5sb2NrZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgndW5sb2NrJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgYSB0b3VjaCBzdGFydCBsaXN0ZW5lciB0byBhdHRlbXB0IGFuIHVubG9jayBpbi5cbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hlbmQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9jaywgdHJ1ZSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgYW4gdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0IGZyb20gdGhlIHBvb2wuIElmIG5vbmUgYXJlIGxlZnQsXG4gICAgICogcmV0dXJuIGEgbmV3IEF1ZGlvIG9iamVjdCBhbmQgdGhyb3cgYSB3YXJuaW5nLlxuICAgICAqIEByZXR1cm4ge0F1ZGlvfSBIVE1MNSBBdWRpbyBvYmplY3QuXG4gICAgICovXG4gICAgX29idGFpbkh0bWw1QXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gUmV0dXJuIHRoZSBuZXh0IG9iamVjdCBmcm9tIHRoZSBwb29sIGlmIG9uZSBleGlzdHMuXG4gICAgICBpZiAoc2VsZi5faHRtbDVBdWRpb1Bvb2wubGVuZ3RoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9odG1sNUF1ZGlvUG9vbC5wb3AoKTtcbiAgICAgIH1cblxuICAgICAgLy8uQ2hlY2sgaWYgdGhlIGF1ZGlvIGlzIGxvY2tlZCBhbmQgdGhyb3cgYSB3YXJuaW5nLlxuICAgICAgdmFyIHRlc3RQbGF5ID0gbmV3IEF1ZGlvKCkucGxheSgpO1xuICAgICAgaWYgKHRlc3RQbGF5ICYmIHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiAodGVzdFBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiB0ZXN0UGxheS50aGVuID09PSAnZnVuY3Rpb24nKSkge1xuICAgICAgICB0ZXN0UGxheS5jYXRjaChmdW5jdGlvbigpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ0hUTUw1IEF1ZGlvIHBvb2wgZXhoYXVzdGVkLCByZXR1cm5pbmcgcG90ZW50aWFsbHkgbG9ja2VkIGF1ZGlvIG9iamVjdC4nKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBuZXcgQXVkaW8oKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGFjdGl2YXRlZCBIVE1MNSBBdWRpbyBvYmplY3QgdG8gdGhlIHBvb2wuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9yZWxlYXNlSHRtbDVBdWRpbzogZnVuY3Rpb24oYXVkaW8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIERvbid0IGFkZCBhdWRpbyB0byB0aGUgcG9vbCBpZiB3ZSBkb24ndCBrbm93IGlmIGl0IGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKGF1ZGlvLl91bmxvY2tlZCkge1xuICAgICAgICBzZWxmLl9odG1sNUF1ZGlvUG9vbC5wdXNoKGF1ZGlvKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEF1dG9tYXRpY2FsbHkgc3VzcGVuZCB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCBhZnRlciBubyBzb3VuZCBoYXMgcGxheWVkIGZvciAzMCBzZWNvbmRzLlxuICAgICAqIFRoaXMgc2F2ZXMgcHJvY2Vzc2luZy9lbmVyZ3kgYW5kIGZpeGVzIHZhcmlvdXMgYnJvd3Nlci1zcGVjaWZpYyBidWdzIHdpdGggYXVkaW8gZ2V0dGluZyBzdHVjay5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9TdXNwZW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kIHx8ICFzZWxmLmN0eCB8fCB0eXBlb2Ygc2VsZi5jdHguc3VzcGVuZCA9PT0gJ3VuZGVmaW5lZCcgfHwgIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgaWYgYW55IHNvdW5kcyBhcmUgcGxheWluZy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgZm9yICh2YXIgaj0wOyBqPHNlbGYuX2hvd2xzW2ldLl9zb3VuZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3NvdW5kc1tqXS5fcGF1c2VkKSB7XG4gICAgICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBzb3VuZCBoYXMgcGxheWVkIGFmdGVyIDMwIHNlY29uZHMsIHN1c3BlbmQgdGhlIGNvbnRleHQuXG4gICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBzZXRUaW1lb3V0KGZ1bmN0aW9uKCkge1xuICAgICAgICBpZiAoIXNlbGYuYXV0b1N1c3BlbmQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgICBzZWxmLnN0YXRlID0gJ3N1c3BlbmRpbmcnO1xuXG4gICAgICAgIC8vIEhhbmRsZSB1cGRhdGluZyB0aGUgc3RhdGUgb2YgdGhlIGF1ZGlvIGNvbnRleHQgYWZ0ZXIgc3VzcGVuZGluZy5cbiAgICAgICAgdmFyIGhhbmRsZVN1c3BlbnNpb24gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3N1c3BlbmRlZCc7XG5cbiAgICAgICAgICBpZiAoc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kKSB7XG4gICAgICAgICAgICBkZWxldGUgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kO1xuICAgICAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICAvLyBFaXRoZXIgdGhlIHN0YXRlIGdldHMgc3VzcGVuZGVkIG9yIGl0IGlzIGludGVycnVwdGVkLlxuICAgICAgICAvLyBFaXRoZXIgd2F5LCB3ZSBuZWVkIHRvIHVwZGF0ZSB0aGUgc3RhdGUgdG8gc3VzcGVuZGVkLlxuICAgICAgICBzZWxmLmN0eC5zdXNwZW5kKCkudGhlbihoYW5kbGVTdXNwZW5zaW9uLCBoYW5kbGVTdXNwZW5zaW9uKTtcbiAgICAgIH0sIDMwMDAwKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEF1dG9tYXRpY2FsbHkgcmVzdW1lIHRoZSBXZWIgQXVkaW8gQXVkaW9Db250ZXh0IHdoZW4gYSBuZXcgc291bmQgaXMgcGxheWVkLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfYXV0b1Jlc3VtZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnJlc3VtZSA9PT0gJ3VuZGVmaW5lZCcgfHwgIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBzZWxmLmN0eC5zdGF0ZSAhPT0gJ2ludGVycnVwdGVkJyAmJiBzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8IHNlbGYuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBzZWxmLmN0eC5zdGF0ZSA9PT0gJ2ludGVycnVwdGVkJykge1xuICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKS50aGVuKGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RhdGUgPSAncnVubmluZyc7XG5cbiAgICAgICAgICAvLyBFbWl0IHRvIGFsbCBIb3dscyB0aGF0IHRoZSBhdWRpbyBoYXMgcmVzdW1lZC5cbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHNlbGYuX2hvd2xzW2ldLl9lbWl0KCdyZXN1bWUnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuc3RhdGUgPT09ICdzdXNwZW5kaW5nJykge1xuICAgICAgICBzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG4gIH07XG5cbiAgLy8gU2V0dXAgdGhlIGdsb2JhbCBhdWRpbyBjb250cm9sbGVyLlxuICB2YXIgSG93bGVyID0gbmV3IEhvd2xlckdsb2JhbCgpO1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgYW4gYXVkaW8gZ3JvdXAgY29udHJvbGxlci5cbiAgICogQHBhcmFtIHtPYmplY3R9IG8gUGFzc2VkIGluIHByb3BlcnRpZXMgZm9yIHRoaXMgZ3JvdXAuXG4gICAqL1xuICB2YXIgSG93bCA9IGZ1bmN0aW9uKG8pIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBUaHJvdyBhbiBlcnJvciBpZiBubyBzb3VyY2UgaXMgcHJvdmlkZWQuXG4gICAgaWYgKCFvLnNyYyB8fCBvLnNyYy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ0FuIGFycmF5IG9mIHNvdXJjZSBmaWxlcyBtdXN0IGJlIHBhc3NlZCB3aXRoIGFueSBuZXcgSG93bC4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBzZWxmLmluaXQobyk7XG4gIH07XG4gIEhvd2wucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgSG93bCBncm91cCBvYmplY3QuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghSG93bGVyLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fYXV0b3BsYXkgPSBvLmF1dG9wbGF5IHx8IGZhbHNlO1xuICAgICAgc2VsZi5fZm9ybWF0ID0gKHR5cGVvZiBvLmZvcm1hdCAhPT0gJ3N0cmluZycpID8gby5mb3JtYXQgOiBbby5mb3JtYXRdO1xuICAgICAgc2VsZi5faHRtbDUgPSBvLmh0bWw1IHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbXV0ZWQgPSBvLm11dGUgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9sb29wID0gby5sb29wIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fcG9vbCA9IG8ucG9vbCB8fCA1O1xuICAgICAgc2VsZi5fcHJlbG9hZCA9ICh0eXBlb2Ygby5wcmVsb2FkID09PSAnYm9vbGVhbicgfHwgby5wcmVsb2FkID09PSAnbWV0YWRhdGEnKSA/IG8ucHJlbG9hZCA6IHRydWU7XG4gICAgICBzZWxmLl9yYXRlID0gby5yYXRlIHx8IDE7XG4gICAgICBzZWxmLl9zcHJpdGUgPSBvLnNwcml0ZSB8fCB7fTtcbiAgICAgIHNlbGYuX3NyYyA9ICh0eXBlb2Ygby5zcmMgIT09ICdzdHJpbmcnKSA/IG8uc3JjIDogW28uc3JjXTtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IG8udm9sdW1lICE9PSB1bmRlZmluZWQgPyBvLnZvbHVtZSA6IDE7XG4gICAgICBzZWxmLl94aHIgPSB7XG4gICAgICAgIG1ldGhvZDogby54aHIgJiYgby54aHIubWV0aG9kID8gby54aHIubWV0aG9kIDogJ0dFVCcsXG4gICAgICAgIGhlYWRlcnM6IG8ueGhyICYmIG8ueGhyLmhlYWRlcnMgPyBvLnhoci5oZWFkZXJzIDogbnVsbCxcbiAgICAgICAgd2l0aENyZWRlbnRpYWxzOiBvLnhociAmJiBvLnhoci53aXRoQ3JlZGVudGlhbHMgPyBvLnhoci53aXRoQ3JlZGVudGlhbHMgOiBmYWxzZSxcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGFsbCBvdGhlciBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IDA7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYuX2VuZFRpbWVycyA9IHt9O1xuICAgICAgc2VsZi5fcXVldWUgPSBbXTtcbiAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uZW5kID0gby5vbmVuZCA/IFt7Zm46IG8ub25lbmR9XSA6IFtdO1xuICAgICAgc2VsZi5fb25mYWRlID0gby5vbmZhZGUgPyBbe2ZuOiBvLm9uZmFkZX1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWQgPSBvLm9ubG9hZCA/IFt7Zm46IG8ub25sb2FkfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubG9hZGVycm9yID0gby5vbmxvYWRlcnJvciA/IFt7Zm46IG8ub25sb2FkZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wbGF5ZXJyb3IgPSBvLm9ucGxheWVycm9yID8gW3tmbjogby5vbnBsYXllcnJvcn1dIDogW107XG4gICAgICBzZWxmLl9vbnBhdXNlID0gby5vbnBhdXNlID8gW3tmbjogby5vbnBhdXNlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheSA9IG8ub25wbGF5ID8gW3tmbjogby5vbnBsYXl9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zdG9wID0gby5vbnN0b3AgPyBbe2ZuOiBvLm9uc3RvcH1dIDogW107XG4gICAgICBzZWxmLl9vbm11dGUgPSBvLm9ubXV0ZSA/IFt7Zm46IG8ub25tdXRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29udm9sdW1lID0gby5vbnZvbHVtZSA/IFt7Zm46IG8ub252b2x1bWV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25yYXRlID0gby5vbnJhdGUgPyBbe2ZuOiBvLm9ucmF0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnNlZWsgPSBvLm9uc2VlayA/IFt7Zm46IG8ub25zZWVrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29udW5sb2NrID0gby5vbnVubG9jayA/IFt7Zm46IG8ub251bmxvY2t9XSA6IFtdO1xuICAgICAgc2VsZi5fb25yZXN1bWUgPSBbXTtcblxuICAgICAgLy8gV2ViIEF1ZGlvIG9yIEhUTUw1IEF1ZGlvP1xuICAgICAgc2VsZi5fd2ViQXVkaW8gPSBIb3dsZXIudXNpbmdXZWJBdWRpbyAmJiAhc2VsZi5faHRtbDU7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgdHJ5IHRvIGVuYWJsZSBhdWRpby5cbiAgICAgIGlmICh0eXBlb2YgSG93bGVyLmN0eCAhPT0gJ3VuZGVmaW5lZCcgJiYgSG93bGVyLmN0eCAmJiBIb3dsZXIuYXV0b1VubG9jaykge1xuICAgICAgICBIb3dsZXIuX3VubG9ja0F1ZGlvKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEtlZXAgdHJhY2sgb2YgdGhpcyBIb3dsIGdyb3VwIGluIHRoZSBnbG9iYWwgY29udHJvbGxlci5cbiAgICAgIEhvd2xlci5faG93bHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gSWYgdGhleSBzZWxlY3RlZCBhdXRvcGxheSwgYWRkIGEgcGxheSBldmVudCB0byB0aGUgbG9hZCBxdWV1ZS5cbiAgICAgIGlmIChzZWxmLl9hdXRvcGxheSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BsYXknLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBsYXkoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VyY2UgZmlsZSB1bmxlc3Mgb3RoZXJ3aXNlIHNwZWNpZmllZC5cbiAgICAgIGlmIChzZWxmLl9wcmVsb2FkICYmIHNlbGYuX3ByZWxvYWQgIT09ICdub25lJykge1xuICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExvYWQgdGhlIGF1ZGlvIGZpbGUuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIGxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHVybCA9IG51bGw7XG5cbiAgICAgIC8vIElmIG5vIGF1ZGlvIGlzIGF2YWlsYWJsZSwgcXVpdCBpbW1lZGlhdGVseS5cbiAgICAgIGlmIChIb3dsZXIubm9BdWRpbykge1xuICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm8gYXVkaW8gc3VwcG9ydC4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgb3VyIHNvdXJjZSBpcyBpbiBhbiBhcnJheS5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5fc3JjID09PSAnc3RyaW5nJykge1xuICAgICAgICBzZWxmLl9zcmMgPSBbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIHRoZSBzb3VyY2VzIGFuZCBwaWNrIHRoZSBmaXJzdCBvbmUgdGhhdCBpcyBjb21wYXRpYmxlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NyYy5sZW5ndGg7IGkrKykge1xuICAgICAgICB2YXIgZXh0LCBzdHI7XG5cbiAgICAgICAgaWYgKHNlbGYuX2Zvcm1hdCAmJiBzZWxmLl9mb3JtYXRbaV0pIHtcbiAgICAgICAgICAvLyBJZiBhbiBleHRlbnNpb24gd2FzIHNwZWNpZmllZCwgdXNlIHRoYXQgaW5zdGVhZC5cbiAgICAgICAgICBleHQgPSBzZWxmLl9mb3JtYXRbaV07XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VyY2UgaXMgYSBzdHJpbmcuXG4gICAgICAgICAgc3RyID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGlmICh0eXBlb2Ygc3RyICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vbi1zdHJpbmcgZm91bmQgaW4gc2VsZWN0ZWQgYXVkaW8gc291cmNlcyAtIGlnbm9yaW5nLicpO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gRXh0cmFjdCB0aGUgZmlsZSBleHRlbnNpb24gZnJvbSB0aGUgVVJMIG9yIGJhc2U2NCBkYXRhIFVSSS5cbiAgICAgICAgICBleHQgPSAvXmRhdGE6YXVkaW9cXC8oW147LF0rKTsvaS5leGVjKHN0cik7XG4gICAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IC9cXC4oW14uXSspJC8uZXhlYyhzdHIuc3BsaXQoJz8nLCAxKVswXSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKGV4dCkge1xuICAgICAgICAgICAgZXh0ID0gZXh0WzFdLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9nIGEgd2FybmluZyBpZiBubyBleHRlbnNpb24gd2FzIGZvdW5kLlxuICAgICAgICBpZiAoIWV4dCkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignTm8gZmlsZSBleHRlbnNpb24gd2FzIGZvdW5kLiBDb25zaWRlciB1c2luZyB0aGUgXCJmb3JtYXRcIiBwcm9wZXJ0eSBvciBzcGVjaWZ5IGFuIGV4dGVuc2lvbi4nKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoaXMgZXh0ZW5zaW9uIGlzIGF2YWlsYWJsZS5cbiAgICAgICAgaWYgKGV4dCAmJiBIb3dsZXIuY29kZWNzKGV4dCkpIHtcbiAgICAgICAgICB1cmwgPSBzZWxmLl9zcmNbaV07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKCF1cmwpIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGNvZGVjIHN1cHBvcnQgZm9yIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fc3JjID0gdXJsO1xuICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGluZyc7XG5cbiAgICAgIC8vIElmIHRoZSBob3N0aW5nIHBhZ2UgaXMgSFRUUFMgYW5kIHRoZSBzb3VyY2UgaXNuJ3QsXG4gICAgICAvLyBkcm9wIGRvd24gdG8gSFRNTDUgQXVkaW8gdG8gYXZvaWQgTWl4ZWQgQ29udGVudCBlcnJvcnMuXG4gICAgICBpZiAod2luZG93LmxvY2F0aW9uLnByb3RvY29sID09PSAnaHR0cHM6JyAmJiB1cmwuc2xpY2UoMCwgNSkgPT09ICdodHRwOicpIHtcbiAgICAgICAgc2VsZi5faHRtbDUgPSB0cnVlO1xuICAgICAgICBzZWxmLl93ZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmVhdGUgYSBuZXcgc291bmQgb2JqZWN0IGFuZCBhZGQgaXQgdG8gdGhlIHBvb2wuXG4gICAgICBuZXcgU291bmQoc2VsZik7XG5cbiAgICAgIC8vIExvYWQgYW5kIGRlY29kZSB0aGUgYXVkaW8gZGF0YSBmb3IgcGxheWJhY2suXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgbG9hZEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBsYXkgYSBzb3VuZCBvciByZXN1bWUgcHJldmlvdXMgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7U3RyaW5nL051bWJlcn0gc3ByaXRlICAgU3ByaXRlIG5hbWUgZm9yIHNwcml0ZSBwbGF5YmFjayBvciBzb3VuZCBpZCB0byBjb250aW51ZSBwcmV2aW91cy5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpbnRlcm5hbCBJbnRlcm5hbCBVc2U6IHRydWUgcHJldmVudHMgZXZlbnQgZmlyaW5nLlxuICAgICAqIEByZXR1cm4ge051bWJlcn0gICAgICAgICAgU291bmQgSUQuXG4gICAgICovXG4gICAgcGxheTogZnVuY3Rpb24oc3ByaXRlLCBpbnRlcm5hbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGlkID0gbnVsbDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIGlmIGEgc3ByaXRlLCBzb3VuZCBpZCBvciBub3RoaW5nIHdhcyBwYXNzZWRcbiAgICAgIGlmICh0eXBlb2Ygc3ByaXRlID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IHNwcml0ZTtcbiAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ3N0cmluZycgJiYgc2VsZi5fc3RhdGUgPT09ICdsb2FkZWQnICYmICFzZWxmLl9zcHJpdGVbc3ByaXRlXSkge1xuICAgICAgICAvLyBJZiB0aGUgcGFzc2VkIHNwcml0ZSBkb2Vzbid0IGV4aXN0LCBkbyBub3RoaW5nLlxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgLy8gVXNlIHRoZSBkZWZhdWx0IHNvdW5kIHNwcml0ZSAocGxheXMgdGhlIGZ1bGwgYXVkaW8gbGVuZ3RoKS5cbiAgICAgICAgc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBzaW5nbGUgcGF1c2VkIHNvdW5kIHRoYXQgaXNuJ3QgZW5kZWQuXG4gICAgICAgIC8vIElmIHRoZXJlIGlzLCBwbGF5IHRoYXQgc291bmQuIElmIG5vdCwgY29udGludWUgYXMgdXN1YWwuXG4gICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICB2YXIgbnVtID0gMDtcbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9wYXVzZWQgJiYgIXNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICAgICAgbnVtKys7XG4gICAgICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzW2ldLl9pZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAobnVtID09PSAxKSB7XG4gICAgICAgICAgICBzcHJpdGUgPSBudWxsO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZCA9IG51bGw7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEdldCB0aGUgc2VsZWN0ZWQgbm9kZSwgb3IgZ2V0IG9uZSBmcm9tIHRoZSBwb29sLlxuICAgICAgdmFyIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5faW5hY3RpdmVTb3VuZCgpO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgIGlmICghc291bmQpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9XG5cbiAgICAgIC8vIFNlbGVjdCB0aGUgc3ByaXRlIGRlZmluaXRpb24uXG4gICAgICBpZiAoaWQgJiYgIXNwcml0ZSkge1xuICAgICAgICBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlIHx8ICdfX2RlZmF1bHQnO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgd2UgbXVzdCB3YWl0IHRvIGdldCB0aGUgYXVkaW8ncyBkdXJhdGlvbi5cbiAgICAgIC8vIFdlIGFsc28gbmVlZCB0byB3YWl0IHRvIG1ha2Ugc3VyZSB3ZSBkb24ndCBydW4gaW50byByYWNlIGNvbmRpdGlvbnMgd2l0aFxuICAgICAgLy8gdGhlIG9yZGVyIG9mIGZ1bmN0aW9uIGNhbGxzLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICAvLyBTZXQgdGhlIHNwcml0ZSB2YWx1ZSBvbiB0aGlzIHNvdW5kLlxuICAgICAgICBzb3VuZC5fc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgICAgIC8vIE1hcmsgdGhpcyBzb3VuZCBhcyBub3QgZW5kZWQgaW4gY2FzZSBhbm90aGVyIHNvdW5kIGlzIHBsYXllZCBiZWZvcmUgdGhpcyBvbmUgbG9hZHMuXG4gICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuXG4gICAgICAgIC8vIEFkZCB0aGUgc291bmQgdG8gdGhlIHF1ZXVlIHRvIGJlIHBsYXllZCBvbiBsb2FkLlxuICAgICAgICB2YXIgc291bmRJZCA9IHNvdW5kLl9pZDtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KHNvdW5kSWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kSWQ7XG4gICAgICB9XG5cbiAgICAgIC8vIERvbid0IHBsYXkgdGhlIHNvdW5kIGlmIGFuIGlkIHdhcyBwYXNzZWQgYW5kIGl0IGlzIGFscmVhZHkgcGxheWluZy5cbiAgICAgIGlmIChpZCAmJiAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAvLyBUcmlnZ2VyIHRoZSBwbGF5IGV2ZW50LCBpbiBvcmRlciB0byBrZWVwIGl0ZXJhdGluZyB0aHJvdWdoIHF1ZXVlLlxuICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCdwbGF5Jyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gc291bmQuX2lkO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIEF1ZGlvQ29udGV4dCBpc24ndCBzdXNwZW5kZWQsIGFuZCByZXN1bWUgaXQgaWYgaXQgaXMuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgSG93bGVyLl9hdXRvUmVzdW1lKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERldGVybWluZSBob3cgbG9uZyB0byBwbGF5IGZvciBhbmQgd2hlcmUgdG8gc3RhcnQgcGxheWluZy5cbiAgICAgIHZhciBzZWVrID0gTWF0aC5tYXgoMCwgc291bmQuX3NlZWsgPiAwID8gc291bmQuX3NlZWsgOiBzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSAvIDEwMDApO1xuICAgICAgdmFyIGR1cmF0aW9uID0gTWF0aC5tYXgoMCwgKChzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzFdKSAvIDEwMDApIC0gc2Vlayk7XG4gICAgICB2YXIgdGltZW91dCA9IChkdXJhdGlvbiAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgdmFyIHN0YXJ0ID0gc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwO1xuICAgICAgdmFyIHN0b3AgPSAoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwO1xuICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgLy8gTWFyayB0aGUgc291bmQgYXMgZW5kZWQgaW5zdGFudGx5IHNvIHRoYXQgdGhpcyBhc3luYyBwbGF5YmFja1xuICAgICAgLy8gZG9lc24ndCBnZXQgZ3JhYmJlZCBieSBhbm90aGVyIGNhbGwgdG8gcGxheSB3aGlsZSB0aGlzIG9uZSB3YWl0cyB0byBzdGFydC5cbiAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuXG4gICAgICAvLyBVcGRhdGUgdGhlIHBhcmFtZXRlcnMgb2YgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNldFBhcmFtcyA9IGZ1bmN0aW9uKCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc2VlaztcbiAgICAgICAgc291bmQuX3N0YXJ0ID0gc3RhcnQ7XG4gICAgICAgIHNvdW5kLl9zdG9wID0gc3RvcDtcbiAgICAgICAgc291bmQuX2xvb3AgPSAhIShzb3VuZC5fbG9vcCB8fCBzZWxmLl9zcHJpdGVbc3ByaXRlXVsyXSk7XG4gICAgICB9O1xuXG4gICAgICAvLyBFbmQgdGhlIHNvdW5kIGluc3RhbnRseSBpZiBzZWVrIGlzIGF0IHRoZSBlbmQuXG4gICAgICBpZiAoc2VlayA+PSBzdG9wKSB7XG4gICAgICAgIHNlbGYuX2VuZGVkKHNvdW5kKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBCZWdpbiB0aGUgYWN0dWFsIHBsYXliYWNrLlxuICAgICAgdmFyIG5vZGUgPSBzb3VuZC5fbm9kZTtcbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAvLyBGaXJlIHRoaXMgd2hlbiB0aGUgc291bmQgaXMgcmVhZHkgdG8gcGxheSB0byBiZWdpbiBXZWIgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5V2ViQXVkaW8gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgIHNldFBhcmFtcygpO1xuICAgICAgICAgIHNlbGYuX3JlZnJlc2hCdWZmZXIoc291bmQpO1xuXG4gICAgICAgICAgLy8gU2V0dXAgdGhlIHBsYXliYWNrIHBhcmFtcy5cbiAgICAgICAgICB2YXIgdm9sID0gKHNvdW5kLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCkgPyAwIDogc291bmQuX3ZvbHVtZTtcbiAgICAgICAgICBub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcblxuICAgICAgICAgIC8vIFBsYXkgdGhlIHNvdW5kIHVzaW5nIHRoZSBzdXBwb3J0ZWQgbWV0aG9kLlxuICAgICAgICAgIGlmICh0eXBlb2Ygbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICBzb3VuZC5fbG9vcCA/IG5vZGUuYnVmZmVyU291cmNlLm5vdGVHcmFpbk9uKDAsIHNlZWssIDg2NDAwKSA6IG5vZGUuYnVmZmVyU291cmNlLm5vdGVHcmFpbk9uKDAsIHNlZWssIGR1cmF0aW9uKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCgwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCgwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gU3RhcnQgYSBuZXcgdGltZXIgaWYgbm9uZSBpcyBwcmVzZW50LlxuICAgICAgICAgIGlmICh0aW1lb3V0ICE9PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgICAgICB9LCAwKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgaWYgKEhvd2xlci5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIEhvd2xlci5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgICBwbGF5V2ViQXVkaW8oKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgYXVkaW8gY29udGV4dCB0byByZXN1bWUgYmVmb3JlIHBsYXlpbmcuXG4gICAgICAgICAgc2VsZi5vbmNlKCdyZXN1bWUnLCBwbGF5V2ViQXVkaW8pO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBGaXJlIHRoaXMgd2hlbiB0aGUgc291bmQgaXMgcmVhZHkgdG8gcGxheSB0byBiZWdpbiBIVE1MNSBBdWRpbyBwbGF5YmFjay5cbiAgICAgICAgdmFyIHBsYXlIdG1sNSA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIG5vZGUuY3VycmVudFRpbWUgPSBzZWVrO1xuICAgICAgICAgIG5vZGUubXV0ZWQgPSBzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgSG93bGVyLl9tdXRlZCB8fCBub2RlLm11dGVkO1xuICAgICAgICAgIG5vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICBub2RlLnBsYXliYWNrUmF0ZSA9IHNvdW5kLl9yYXRlO1xuXG4gICAgICAgICAgLy8gU29tZSBicm93c2VycyB3aWxsIHRocm93IGFuIGVycm9yIGlmIHRoaXMgaXMgY2FsbGVkIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIHBsYXkgPSBub2RlLnBsYXkoKTtcblxuICAgICAgICAgICAgLy8gU3VwcG9ydCBvbGRlciBicm93c2VycyB0aGF0IGRvbid0IHN1cHBvcnQgcHJvbWlzZXMsIGFuZCB0aHVzIGRvbid0IGhhdmUgdGhpcyBpc3N1ZS5cbiAgICAgICAgICAgIGlmIChwbGF5ICYmIHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiAocGxheSBpbnN0YW5jZW9mIFByb21pc2UgfHwgdHlwZW9mIHBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgICAgICAgLy8gSW1wbGVtZW50cyBhIGxvY2sgdG8gcHJldmVudCBET01FeGNlcHRpb246IFRoZSBwbGF5KCkgcmVxdWVzdCB3YXMgaW50ZXJydXB0ZWQgYnkgYSBjYWxsIHRvIHBhdXNlKCkuXG4gICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcblxuICAgICAgICAgICAgICAvLyBTZXQgcGFyYW0gdmFsdWVzIGltbWVkaWF0ZWx5LlxuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcblxuICAgICAgICAgICAgICAvLyBSZWxlYXNlcyB0aGUgbG9jayBhbmQgZXhlY3V0ZXMgcXVldWVkIGFjdGlvbnMuXG4gICAgICAgICAgICAgIHBsYXlcbiAgICAgICAgICAgICAgICAudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICBub2RlLl91bmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCAnUGxheWJhY2sgd2FzIHVuYWJsZSB0byBzdGFydC4gVGhpcyBpcyBtb3N0IGNvbW1vbmx5IGFuIGlzc3VlICcgK1xuICAgICAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG5cbiAgICAgICAgICAgICAgICAgIC8vIFJlc2V0IHRoZSBlbmRlZCBhbmQgcGF1c2VkIHZhbHVlcy5cbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgIHNldFBhcmFtcygpO1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dGluZyByYXRlIGJlZm9yZSBwbGF5aW5nIHdvbid0IHdvcmsgaW4gSUUsIHNvIHdlIHNldCBpdCBhZ2FpbiBoZXJlLlxuICAgICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgICAgLy8gSWYgdGhlIG5vZGUgaXMgc3RpbGwgcGF1c2VkLCB0aGVuIHdlIGNhbiBhc3N1bWUgdGhlcmUgd2FzIGEgcGxheWJhY2sgaXNzdWUuXG4gICAgICAgICAgICBpZiAobm9kZS5wYXVzZWQpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCAnUGxheWJhY2sgd2FzIHVuYWJsZSB0byBzdGFydC4gVGhpcyBpcyBtb3N0IGNvbW1vbmx5IGFuIGlzc3VlICcgK1xuICAgICAgICAgICAgICAgICdvbiBtb2JpbGUgZGV2aWNlcyBhbmQgQ2hyb21lIHdoZXJlIHBsYXliYWNrIHdhcyBub3Qgd2l0aGluIGEgdXNlciBpbnRlcmFjdGlvbi4nKTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBTZXR1cCB0aGUgZW5kIHRpbWVyIG9uIHNwcml0ZXMgb3IgbGlzdGVuIGZvciB0aGUgZW5kZWQgZXZlbnQuXG4gICAgICAgICAgICBpZiAoc3ByaXRlICE9PSAnX19kZWZhdWx0JyB8fCBzb3VuZC5fbG9vcCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAvLyBGaXJlIGVuZGVkIG9uIHRoaXMgYXVkaW8gbm9kZS5cbiAgICAgICAgICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG5cbiAgICAgICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgICAgIG5vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSwgZmFsc2UpO1xuICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICBub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gSWYgdGhpcyBpcyBzdHJlYW1pbmcgYXVkaW8sIG1ha2Ugc3VyZSB0aGUgc3JjIGlzIHNldCBhbmQgbG9hZCBhZ2Fpbi5cbiAgICAgICAgaWYgKG5vZGUuc3JjID09PSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnKSB7XG4gICAgICAgICAgbm9kZS5zcmMgPSBzZWxmLl9zcmM7XG4gICAgICAgICAgbm9kZS5sb2FkKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBQbGF5IGltbWVkaWF0ZWx5IGlmIHJlYWR5LCBvciB3YWl0IGZvciB0aGUgJ2NhbnBsYXl0aHJvdWdoJ2UgdmVudC5cbiAgICAgICAgdmFyIGxvYWRlZE5vUmVhZHlTdGF0ZSA9ICh3aW5kb3cgJiYgd2luZG93LmVqZWN0YSkgfHwgKCFub2RlLnJlYWR5U3RhdGUgJiYgSG93bGVyLl9uYXZpZ2F0b3IuaXNDb2Nvb25KUyk7XG4gICAgICAgIGlmIChub2RlLnJlYWR5U3RhdGUgPj0gMyB8fCBsb2FkZWROb1JlYWR5U3RhdGUpIHtcbiAgICAgICAgICBwbGF5SHRtbDUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGluZyc7XG5cbiAgICAgICAgICB2YXIgbGlzdGVuZXIgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIC8vIEJlZ2luIHBsYXliYWNrLlxuICAgICAgICAgICAgcGxheUh0bWw1KCk7XG5cbiAgICAgICAgICAgIC8vIENsZWFyIHRoaXMgbGlzdGVuZXIuXG4gICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIGxpc3RlbmVyLCBmYWxzZSk7XG4gICAgICAgICAgfTtcbiAgICAgICAgICBub2RlLmFkZEV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIGxpc3RlbmVyLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUGF1c2UgcGxheWJhY2sgYW5kIHNhdmUgY3VycmVudCBwb3NpdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gcGF1c2UgYWxsIGluIGdyb3VwKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIHBhdXNlOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCBvciBhIHBsYXkoKSBwcm9taXNlIGlzIHBlbmRpbmcsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBwYXVzZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGF1c2UnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBhdXNlKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBwYXVzZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSBlbmQgdGltZXIuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRzW2ldKTtcblxuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgICAvLyBSZXNldCB0aGUgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNlbGYuc2VlayhpZHNbaV0pO1xuICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmICghc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5ub3RlT2ZmKDApO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSB8fCBzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGF1c2UoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXJlIHRoZSBwYXVzZSBldmVudCwgdW5sZXNzIGB0cnVlYCBpcyBwYXNzZWQgYXMgdGhlIDJuZCBhcmd1bWVudC5cbiAgICAgICAgaWYgKCFhcmd1bWVudHNbMV0pIHtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdwYXVzZScsIHNvdW5kID8gc291bmQuX2lkIDogbnVsbCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFN0b3AgcGxheWJhY2sgYW5kIHJlc2V0IHRvIHN0YXJ0LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElEIChlbXB0eSB0byBzdG9wIGFsbCBpbiBncm91cCkuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIHN0b3A6IGZ1bmN0aW9uKGlkLCBpbnRlcm5hbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHN0b3Agd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3N0b3AnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnN0b3AoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIHN0b3BwZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSBlbmQgdGltZXIuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRzW2ldKTtcblxuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAvLyBSZXNldCB0aGUgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291bmQncyBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgaGFzIGJlZW4gY3JlYXRlZC5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AoMCk7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG5cbiAgICAgICAgICAgICAgLy8gSWYgdGhpcyBpcyBhIGxpdmUgc3RyZWFtLCBzdG9wIGRvd25sb2FkIG9uY2UgdGhlIGF1ZGlvIGlzIHN0b3BwZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0b3AnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTXV0ZS91bm11dGUgYSBzaW5nbGUgc291bmQgb3IgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gbXV0ZWQgU2V0IHRvIHRydWUgdG8gbXV0ZSBhbmQgZmFsc2UgdG8gdW5tdXRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICAgVGhlIHNvdW5kIElEIHRvIHVwZGF0ZSAob21pdCB0byBtdXRlL3VubXV0ZSBhbGwpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQsIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gbXV0ZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdtdXRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5tdXRlKG11dGVkLCBpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgYXBwbHlpbmcgbXV0ZS91bm11dGUgdG8gYWxsIHNvdW5kcywgdXBkYXRlIHRoZSBncm91cCdzIHZhbHVlLlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBtdXRlZCA9PT0gJ2Jvb2xlYW4nKSB7XG4gICAgICAgICAgc2VsZi5fbXV0ZWQgPSBtdXRlZDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fbXV0ZWQ7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgbXV0ZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIGFjdGl2ZSBmYWRlIGFuZCBzZXQgdGhlIHZvbHVtZSB0byB0aGUgZW5kIHZhbHVlLlxuICAgICAgICAgIGlmIChzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKG11dGVkID8gMCA6IHNvdW5kLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLm11dGVkID0gSG93bGVyLl9tdXRlZCA/IHRydWUgOiBtdXRlZDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdtdXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgdm9sdW1lIG9mIHRoaXMgc291bmQgb3Igb2YgdGhlIEhvd2wgZ3JvdXAuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHZvbHVtZSgpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3Mgdm9sdW1lIHZhbHVlLlxuICAgICAqICAgdm9sdW1lKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqICAgdm9sdW1lKHZvbCkgLT4gU2V0cyB0aGUgdm9sdW1lIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgdm9sdW1lKHZvbCwgaWQpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHZvbHVtZS5cbiAgICAgKi9cbiAgICB2b2x1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgdm9sLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgdmFsdWUgb2YgdGhlIGdyb3Vwcycgdm9sdW1lLlxuICAgICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSB8fCBhcmdzLmxlbmd0aCA9PT0gMiAmJiB0eXBlb2YgYXJnc1sxXSA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHZvbHVtZS5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPj0gMikge1xuICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgb3IgcmV0dXJuIHRoZSBjdXJyZW50IHZvbHVtZS5cbiAgICAgIHZhciBzb3VuZDtcbiAgICAgIGlmICh0eXBlb2Ygdm9sICE9PSAndW5kZWZpbmVkJyAmJiB2b2wgPj0gMCAmJiB2b2wgPD0gMSkge1xuICAgICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSB2b2x1bWUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICAgIGV2ZW50OiAndm9sdW1lJyxcbiAgICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYudm9sdW1lLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHZvbHVtZS5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG5cbiAgICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgICBpZiAoIWFyZ3NbMl0pIHtcbiAgICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRbaV0pO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gdm9sICogSG93bGVyLnZvbHVtZSgpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCd2b2x1bWUnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQgPSBpZCA/IHNlbGYuX3NvdW5kQnlJZChpZCkgOiBzZWxmLl9zb3VuZHNbMF07XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl92b2x1bWUgOiAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmFkZSBhIGN1cnJlbnRseSBwbGF5aW5nIHNvdW5kIGJldHdlZW4gdHdvIHZvbHVtZXMgKGlmIG5vIGlkIGlzIHBhc3NlZCwgYWxsIHNvdW5kcyB3aWxsIGZhZGUpLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIChvbWl0IHRvIGZhZGUgYWxsIHNvdW5kcykuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBmYWRlOiBmdW5jdGlvbihmcm9tLCB0bywgbGVuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGZhZGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ2ZhZGUnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLmZhZGUoZnJvbSwgdG8sIGxlbiwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdG8vZnJvbS9sZW4gdmFsdWVzIGFyZSBudW1iZXJzLlxuICAgICAgZnJvbSA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQoZnJvbSkpLCAxKTtcbiAgICAgIHRvID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgcGFyc2VGbG9hdCh0bykpLCAxKTtcbiAgICAgIGxlbiA9IHBhcnNlRmxvYXQobGVuKTtcblxuICAgICAgLy8gU2V0IHRoZSB2b2x1bWUgdG8gdGhlIHN0YXJ0IHBvc2l0aW9uLlxuICAgICAgc2VsZi52b2x1bWUoZnJvbSwgaWQpO1xuXG4gICAgICAvLyBGYWRlIHRoZSB2b2x1bWUgb2Ygb25lIG9yIGFsbCBzb3VuZHMuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBsaW5lYXIgZmFkZSBvciBmYWxsIGJhY2sgdG8gdGltZW91dHMgd2l0aCBIVE1MNSBBdWRpby5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gU3RvcCB0aGUgcHJldmlvdXMgZmFkZSBpZiBubyBzcHJpdGUgaXMgYmVpbmcgdXNlZCAob3RoZXJ3aXNlLCB2b2x1bWUgaGFuZGxlcyB0aGlzKS5cbiAgICAgICAgICBpZiAoIWlkKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIElmIHdlIGFyZSB1c2luZyBXZWIgQXVkaW8sIGxldCB0aGUgbmF0aXZlIG1ldGhvZHMgZG8gdGhlIGFjdHVhbCBmYWRlLlxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICB2YXIgY3VycmVudFRpbWUgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICAgICAgdmFyIGVuZCA9IGN1cnJlbnRUaW1lICsgKGxlbiAvIDEwMDApO1xuICAgICAgICAgICAgc291bmQuX3ZvbHVtZSA9IGZyb207XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKGZyb20sIGN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodG8sIGVuZCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fc3RhcnRGYWRlSW50ZXJ2YWwoc291bmQsIGZyb20sIHRvLCBsZW4sIGlkc1tpXSwgdHlwZW9mIGlkID09PSAndW5kZWZpbmVkJyk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFN0YXJ0cyB0aGUgaW50ZXJuYWwgaW50ZXJ2YWwgdG8gZmFkZSBhIHNvdW5kLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gc291bmQgUmVmZXJlbmNlIHRvIHNvdW5kIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBmcm9tIFRoZSB2YWx1ZSB0byBmYWRlIGZyb20gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gdG8gICBUaGUgdm9sdW1lIHRvIGZhZGUgdG8gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbGVuICBUaW1lIGluIG1pbGxpc2Vjb25kcyB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICBUaGUgc291bmQgaWQgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpc0dyb3VwICAgSWYgdHJ1ZSwgc2V0IHRoZSB2b2x1bWUgb24gdGhlIGdyb3VwLlxuICAgICAqL1xuICAgIF9zdGFydEZhZGVJbnRlcnZhbDogZnVuY3Rpb24oc291bmQsIGZyb20sIHRvLCBsZW4sIGlkLCBpc0dyb3VwKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgdm9sID0gZnJvbTtcbiAgICAgIHZhciBkaWZmID0gdG8gLSBmcm9tO1xuICAgICAgdmFyIHN0ZXBzID0gTWF0aC5hYnMoZGlmZiAvIDAuMDEpO1xuICAgICAgdmFyIHN0ZXBMZW4gPSBNYXRoLm1heCg0LCAoc3RlcHMgPiAwKSA/IGxlbiAvIHN0ZXBzIDogbGVuKTtcbiAgICAgIHZhciBsYXN0VGljayA9IERhdGUubm93KCk7XG5cbiAgICAgIC8vIFN0b3JlIHRoZSB2YWx1ZSBiZWluZyBmYWRlZCB0by5cbiAgICAgIHNvdW5kLl9mYWRlVG8gPSB0bztcblxuICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgdmFsdWUgb24gZWFjaCBpbnRlcnZhbCB0aWNrLlxuICAgICAgc291bmQuX2ludGVydmFsID0gc2V0SW50ZXJ2YWwoZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIGJhc2VkIG9uIHRoZSB0aW1lIHNpbmNlIHRoZSBsYXN0IHRpY2suXG4gICAgICAgIHZhciB0aWNrID0gKERhdGUubm93KCkgLSBsYXN0VGljaykgLyBsZW47XG4gICAgICAgIGxhc3RUaWNrID0gRGF0ZS5ub3coKTtcbiAgICAgICAgdm9sICs9IGRpZmYgKiB0aWNrO1xuXG4gICAgICAgIC8vIFJvdW5kIHRvIHdpdGhpbiAyIGRlY2ltYWwgcG9pbnRzLlxuICAgICAgICB2b2wgPSBNYXRoLnJvdW5kKHZvbCAqIDEwMCkgLyAxMDA7XG5cbiAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSB2b2x1bWUgaXMgaW4gdGhlIHJpZ2h0IGJvdW5kcy5cbiAgICAgICAgaWYgKGRpZmYgPCAwKSB7XG4gICAgICAgICAgdm9sID0gTWF0aC5tYXgodG8sIHZvbCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdm9sID0gTWF0aC5taW4odG8sIHZvbCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGFuZ2UgdGhlIHZvbHVtZS5cbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLnZvbHVtZSh2b2wsIHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwJ3Mgdm9sdW1lLlxuICAgICAgICBpZiAoaXNHcm91cCkge1xuICAgICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFdoZW4gdGhlIGZhZGUgaXMgY29tcGxldGUsIHN0b3AgaXQgYW5kIGZpcmUgZXZlbnQuXG4gICAgICAgIGlmICgodG8gPCBmcm9tICYmIHZvbCA8PSB0bykgfHwgKHRvID4gZnJvbSAmJiB2b2wgPj0gdG8pKSB7XG4gICAgICAgICAgY2xlYXJJbnRlcnZhbChzb3VuZC5faW50ZXJ2YWwpO1xuICAgICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgICAgc2VsZi52b2x1bWUodG8sIHNvdW5kLl9pZCk7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnZmFkZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH0sIHN0ZXBMZW4pO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBJbnRlcm5hbCBtZXRob2QgdGhhdCBzdG9wcyB0aGUgY3VycmVudGx5IHBsYXlpbmcgZmFkZSB3aGVuXG4gICAgICogYSBuZXcgZmFkZSBzdGFydHMsIHZvbHVtZSBpcyBjaGFuZ2VkIG9yIHRoZSBzb3VuZCBpcyBzdG9wcGVkLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX3N0b3BGYWRlOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcblxuICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9pbnRlcnZhbCkge1xuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcyhIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgc291bmQuX2ludGVydmFsID0gbnVsbDtcbiAgICAgICAgc2VsZi52b2x1bWUoc291bmQuX2ZhZGVUbywgaWQpO1xuICAgICAgICBzb3VuZC5fZmFkZVRvID0gbnVsbDtcbiAgICAgICAgc2VsZi5fZW1pdCgnZmFkZScsIGlkKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIGxvb3AgcGFyYW1ldGVyIG9uIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIGxvb3AoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIGxvb3AgdmFsdWUuXG4gICAgICogICBsb29wKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGxvb3AgdmFsdWUuXG4gICAgICogICBsb29wKGxvb3ApIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgZm9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgbG9vcChsb29wLCBpZCkgLT4gU2V0cyB0aGUgbG9vcCB2YWx1ZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9Cb29sZWFufSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCBsb29wIHZhbHVlLlxuICAgICAqL1xuICAgIGxvb3A6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgbG9vcCwgaWQsIHNvdW5kO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBmb3IgbG9vcCBhbmQgaWQuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoZSBncm91J3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX2xvb3A7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIGlmICh0eXBlb2YgYXJnc1swXSA9PT0gJ2Jvb2xlYW4nKSB7XG4gICAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgICAgc2VsZi5fbG9vcCA9IGxvb3A7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gUmV0dXJuIHRoaXMgc291bmQncyBsb29wIHZhbHVlLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKHBhcnNlSW50KGFyZ3NbMF0sIDEwKSk7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX2xvb3AgOiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBsb29wID0gYXJnc1swXTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIGxvb3BlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgc291bmQuX2xvb3AgPSBsb29wO1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wID0gbG9vcDtcbiAgICAgICAgICAgIGlmIChsb29wKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wU3RhcnQgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BFbmQgPSBzb3VuZC5fc3RvcDtcblxuICAgICAgICAgICAgICAvLyBJZiBwbGF5aW5nLCByZXN0YXJ0IHBsYXliYWNrIHRvIGVuc3VyZSBsb29waW5nIHVwZGF0ZXMuXG4gICAgICAgICAgICAgIGlmIChzZWxmLnBsYXlpbmcoaWRzW2ldKSkge1xuICAgICAgICAgICAgICAgIHNlbGYucGF1c2UoaWRzW2ldLCB0cnVlKTtcbiAgICAgICAgICAgICAgICBzZWxmLnBsYXkoaWRzW2ldLCB0cnVlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICByYXRlKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqICAgcmF0ZShyYXRlKSAtPiBTZXRzIHRoZSBwbGF5YmFjayByYXRlIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgcmF0ZShyYXRlLCBpZCkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqL1xuICAgIHJhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgcmF0ZSwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcmF0ZSBvZiB0aGUgZmlyc3Qgbm9kZS5cbiAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgcmF0ZSB2YWx1ZS5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJhdGUgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIHJhdGUgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gVXBkYXRlIHRoZSBwbGF5YmFjayByYXRlIG9yIHJldHVybiB0aGUgY3VycmVudCB2YWx1ZS5cbiAgICAgIHZhciBzb3VuZDtcbiAgICAgIGlmICh0eXBlb2YgcmF0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2UgcGxheWJhY2sgcmF0ZSB3aGVuIGNhcGFibGUuXG4gICAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICAgIGV2ZW50OiAncmF0ZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnJhdGUuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAgcmF0ZS5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzZWxmLl9yYXRlID0gcmF0ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSBvbmUgb3IgYWxsIHZvbHVtZXMuXG4gICAgICAgIGlkID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8aWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgICAgLy8gS2VlcCB0cmFjayBvZiBvdXIgcG9zaXRpb24gd2hlbiB0aGUgcmF0ZSBjaGFuZ2VkIGFuZCB1cGRhdGUgdGhlIHBsYXliYWNrXG4gICAgICAgICAgICAvLyBzdGFydCBwb3NpdGlvbiBzbyB3ZSBjYW4gcHJvcGVybHkgYWRqdXN0IHRoZSBzZWVrIHBvc2l0aW9uIGZvciB0aW1lIGVsYXBzZWQuXG4gICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkW2ldKSkge1xuICAgICAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSBzZWxmLnNlZWsoaWRbaV0pO1xuICAgICAgICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gc2VsZi5fd2ViQXVkaW8gPyBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lIDogc291bmQuX3BsYXlTdGFydDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHNvdW5kLl9yYXRlID0gcmF0ZTtcblxuICAgICAgICAgICAgLy8gQ2hhbmdlIHRoZSBwbGF5YmFjayByYXRlLlxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UucGxheWJhY2tSYXRlLnNldFZhbHVlQXRUaW1lKHJhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wbGF5YmFja1JhdGUgPSByYXRlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBSZXNldCB0aGUgdGltZXJzLlxuICAgICAgICAgICAgdmFyIHNlZWsgPSBzZWxmLnNlZWsoaWRbaV0pO1xuICAgICAgICAgICAgdmFyIGR1cmF0aW9uID0gKChzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0pIC8gMTAwMCkgLSBzZWVrO1xuICAgICAgICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcblxuICAgICAgICAgICAgLy8gU3RhcnQgYSBuZXcgZW5kIHRpbWVyIGlmIHNvdW5kIGlzIGFscmVhZHkgcGxheWluZy5cbiAgICAgICAgICAgIGlmIChzZWxmLl9lbmRUaW1lcnNbaWRbaV1dIHx8ICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRbaV0pO1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbaWRbaV1dID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3JhdGUnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcmF0ZSA6IHNlbGYuX3JhdGU7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBzZWVrIHBvc2l0aW9uIG9mIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHNlZWsoKSAtPiBSZXR1cm5zIHRoZSBmaXJzdCBzb3VuZCBub2RlJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICogICBzZWVrKHNlZWspIC0+IFNldHMgdGhlIHNlZWsgcG9zaXRpb24gb2YgdGhlIGZpcnN0IHNvdW5kIG5vZGUuXG4gICAgICogICBzZWVrKHNlZWssIGlkKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICovXG4gICAgc2VlazogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciBzZWVrLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFdlIHdpbGwgc2ltcGx5IHJldHVybiB0aGUgY3VycmVudCBwb3NpdGlvbiBvZiB0aGUgZmlyc3Qgbm9kZS5cbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHNlZWsgcG9zaXRpb24uXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICAgIHNlZWsgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIHNlZWsgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlcmUgaXMgbm8gSUQsIGJhaWwgb3V0LlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gc2VlayB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnc2VlaycsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuc2Vlay5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2Ygc2VlayA9PT0gJ251bWJlcicgJiYgc2VlayA+PSAwKSB7XG4gICAgICAgICAgLy8gUGF1c2UgdGhlIHNvdW5kIGFuZCB1cGRhdGUgcG9zaXRpb24gZm9yIHJlc3RhcnRpbmcgcGxheWJhY2suXG4gICAgICAgICAgdmFyIHBsYXlpbmcgPSBzZWxmLnBsYXlpbmcoaWQpO1xuICAgICAgICAgIGlmIChwbGF5aW5nKSB7XG4gICAgICAgICAgICBzZWxmLnBhdXNlKGlkLCB0cnVlKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBNb3ZlIHRoZSBwb3NpdGlvbiBvZiB0aGUgdHJhY2sgYW5kIGNhbmNlbCB0aW1lci5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZCk7XG5cbiAgICAgICAgICAvLyBVcGRhdGUgdGhlIHNlZWsgcG9zaXRpb24gZm9yIEhUTUw1IEF1ZGlvLlxuICAgICAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuY3VycmVudFRpbWUgPSBzZWVrO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFNlZWsgYW5kIGVtaXQgd2hlbiByZWFkeS5cbiAgICAgICAgICB2YXIgc2Vla0FuZEVtaXQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGlmIHRoZSBzb3VuZCB3YXMgcGxheWluZy5cbiAgICAgICAgICAgIGlmIChwbGF5aW5nKSB7XG4gICAgICAgICAgICAgIHNlbGYucGxheShpZCwgdHJ1ZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3NlZWsnLCBpZCk7XG4gICAgICAgICAgfTtcblxuICAgICAgICAgIC8vIFdhaXQgZm9yIHRoZSBwbGF5IGxvY2sgdG8gYmUgdW5zZXQgYmVmb3JlIGVtaXR0aW5nIChIVE1MNSBBdWRpbykuXG4gICAgICAgICAgaWYgKHBsYXlpbmcgJiYgIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICB2YXIgZW1pdFNlZWsgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgaWYgKCFzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBzZXRUaW1lb3V0KGVtaXRTZWVrLCAwKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc2Vla0FuZEVtaXQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICB2YXIgcmVhbFRpbWUgPSBzZWxmLnBsYXlpbmcoaWQpID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSAtIHNvdW5kLl9wbGF5U3RhcnQgOiAwO1xuICAgICAgICAgICAgdmFyIHJhdGVTZWVrID0gc291bmQuX3JhdGVTZWVrID8gc291bmQuX3JhdGVTZWVrIC0gc291bmQuX3NlZWsgOiAwO1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9zZWVrICsgKHJhdGVTZWVrICsgcmVhbFRpbWUgKiBNYXRoLmFicyhzb3VuZC5fcmF0ZSkpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICByZXR1cm4gc291bmQuX25vZGUuY3VycmVudFRpbWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBhIHNwZWNpZmljIHNvdW5kIGlzIGN1cnJlbnRseSBwbGF5aW5nIG9yIG5vdCAoaWYgaWQgaXMgcHJvdmlkZWQpLCBvciBjaGVjayBpZiBhdCBsZWFzdCBvbmUgb2YgdGhlIHNvdW5kcyBpbiB0aGUgZ3JvdXAgaXMgcGxheWluZyBvciBub3QuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgaWQgVGhlIHNvdW5kIGlkIHRvIGNoZWNrLiBJZiBub25lIGlzIHBhc3NlZCwgdGhlIHdob2xlIHNvdW5kIGdyb3VwIGlzIGNoZWNrZWQuXG4gICAgICogQHJldHVybiB7Qm9vbGVhbn0gVHJ1ZSBpZiBwbGF5aW5nIGFuZCBmYWxzZSBpZiBub3QuXG4gICAgICovXG4gICAgcGxheWluZzogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gQ2hlY2sgdGhlIHBhc3NlZCBzb3VuZCBJRCAoaWYgYW55KS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICdudW1iZXInKSB7XG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/ICFzb3VuZC5fcGF1c2VkIDogZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIE90aGVyd2lzZSwgbG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGNoZWNrIGlmIGFueSBhcmUgcGxheWluZy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKCFzZWxmLl9zb3VuZHNbaV0uX3BhdXNlZCkge1xuICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IHRoZSBkdXJhdGlvbiBvZiB0aGlzIHNvdW5kLiBQYXNzaW5nIGEgc291bmQgaWQgd2lsbCByZXR1cm4gdGhlIHNwcml0ZSBkdXJhdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHJldHVybiBmdWxsIHNvdXJjZSBkdXJhdGlvbi5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9IEF1ZGlvIGR1cmF0aW9uIGluIHNlY29uZHMuXG4gICAgICovXG4gICAgZHVyYXRpb246IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZHVyYXRpb24gPSBzZWxmLl9kdXJhdGlvbjtcblxuICAgICAgLy8gSWYgd2UgcGFzcyBhbiBJRCwgZ2V0IHRoZSBzb3VuZCBhbmQgcmV0dXJuIHRoZSBzcHJpdGUgbGVuZ3RoLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBkdXJhdGlvbiA9IHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVsxXSAvIDEwMDA7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBkdXJhdGlvbjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJucyB0aGUgY3VycmVudCBsb2FkZWQgc3RhdGUgb2YgdGhpcyBIb3dsLlxuICAgICAqIEByZXR1cm4ge1N0cmluZ30gJ3VubG9hZGVkJywgJ2xvYWRpbmcnLCAnbG9hZGVkJ1xuICAgICAqL1xuICAgIHN0YXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB0aGlzLl9zdGF0ZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IHRoZSBjdXJyZW50IEhvd2wgb2JqZWN0LlxuICAgICAqIFRoaXMgd2lsbCBpbW1lZGlhdGVseSBzdG9wIGFsbCBzb3VuZCBpbnN0YW5jZXMgYXR0YWNoZWQgdG8gdGhpcyBncm91cC5cbiAgICAgKi9cbiAgICB1bmxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTdG9wIHBsYXlpbmcgYW55IGFjdGl2ZSBzb3VuZHMuXG4gICAgICB2YXIgc291bmRzID0gc2VsZi5fc291bmRzO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPHNvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBTdG9wIHRoZSBzb3VuZCBpZiBpdCBpcyBjdXJyZW50bHkgcGxheWluZy5cbiAgICAgICAgaWYgKCFzb3VuZHNbaV0uX3BhdXNlZCkge1xuICAgICAgICAgIHNlbGYuc3RvcChzb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJlbW92ZSB0aGUgc291cmNlIG9yIGRpc2Nvbm5lY3QuXG4gICAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAvLyBTZXQgdGhlIHNvdXJjZSB0byAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAgICAgIHNlbGYuX2NsZWFyU291bmQoc291bmRzW2ldLl9ub2RlKTtcblxuICAgICAgICAgIC8vIFJlbW92ZSBhbnkgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlcnJvcicsIHNvdW5kc1tpXS5fZXJyb3JGbiwgZmFsc2UpO1xuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzb3VuZHNbaV0uX2xvYWRGbiwgZmFsc2UpO1xuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNvdW5kc1tpXS5fZW5kRm4sIGZhbHNlKTtcblxuICAgICAgICAgIC8vIFJlbGVhc2UgdGhlIEF1ZGlvIG9iamVjdCBiYWNrIHRvIHRoZSBwb29sLlxuICAgICAgICAgIEhvd2xlci5fcmVsZWFzZUh0bWw1QXVkaW8oc291bmRzW2ldLl9ub2RlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEVtcHR5IG91dCBhbGwgb2YgdGhlIG5vZGVzLlxuICAgICAgICBkZWxldGUgc291bmRzW2ldLl9ub2RlO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSBhbGwgdGltZXJzIGFyZSBjbGVhcmVkIG91dC5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZHNbaV0uX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVtb3ZlIHRoZSByZWZlcmVuY2VzIGluIHRoZSBnbG9iYWwgSG93bGVyIG9iamVjdC5cbiAgICAgIHZhciBpbmRleCA9IEhvd2xlci5faG93bHMuaW5kZXhPZihzZWxmKTtcbiAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgIEhvd2xlci5faG93bHMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGVsZXRlIHRoaXMgc291bmQgZnJvbSB0aGUgY2FjaGUgKGlmIG5vIG90aGVyIEhvd2wgaXMgdXNpbmcgaXQpLlxuICAgICAgdmFyIHJlbUNhY2hlID0gdHJ1ZTtcbiAgICAgIGZvciAoaT0wOyBpPEhvd2xlci5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKEhvd2xlci5faG93bHNbaV0uX3NyYyA9PT0gc2VsZi5fc3JjIHx8IHNlbGYuX3NyYy5pbmRleE9mKEhvd2xlci5faG93bHNbaV0uX3NyYykgPj0gMCkge1xuICAgICAgICAgIHJlbUNhY2hlID0gZmFsc2U7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGNhY2hlICYmIHJlbUNhY2hlKSB7XG4gICAgICAgIGRlbGV0ZSBjYWNoZVtzZWxmLl9zcmNdO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciBnbG9iYWwgZXJyb3JzLlxuICAgICAgSG93bGVyLm5vQXVkaW8gPSBmYWxzZTtcblxuICAgICAgLy8gQ2xlYXIgb3V0IGBzZWxmYC5cbiAgICAgIHNlbGYuX3N0YXRlID0gJ3VubG9hZGVkJztcbiAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgc2VsZiA9IG51bGw7XG5cbiAgICAgIHJldHVybiBudWxsO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMaXN0ZW4gdG8gYSBjdXN0b20gZXZlbnQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIGNhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSBsaXN0ZW4gdG8gZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBvbmNlICAoSU5URVJOQUwpIE1hcmtzIGV2ZW50IHRvIGZpcmUgb25seSBvbmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb246IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQsIG9uY2UpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKG9uY2UgPyB7aWQ6IGlkLCBmbjogZm4sIG9uY2U6IG9uY2V9IDoge2lkOiBpZCwgZm46IGZufSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZW1vdmUgYSBjdXN0b20gZXZlbnQuIENhbGwgd2l0aG91dCBwYXJhbWV0ZXJzIHRvIHJlbW92ZSBhbGwgZXZlbnRzLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byByZW1vdmUuIExlYXZlIGVtcHR5IHRvIHJlbW92ZSBhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSByZW1vdmUgZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb2ZmOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcbiAgICAgIHZhciBpID0gMDtcblxuICAgICAgLy8gQWxsb3cgcGFzc2luZyBqdXN0IGFuIGV2ZW50IGFuZCBJRC5cbiAgICAgIGlmICh0eXBlb2YgZm4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIGlkID0gZm47XG4gICAgICAgIGZuID0gbnVsbDtcbiAgICAgIH1cblxuICAgICAgaWYgKGZuIHx8IGlkKSB7XG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgcmVtb3ZlIHRoZSBwYXNzZWQgZnVuY3Rpb24uXG4gICAgICAgIGZvciAoaT0wOyBpPGV2ZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIHZhciBpc0lkID0gKGlkID09PSBldmVudHNbaV0uaWQpO1xuICAgICAgICAgIGlmIChmbiA9PT0gZXZlbnRzW2ldLmZuICYmIGlzSWQgfHwgIWZuICYmIGlzSWQpIHtcbiAgICAgICAgICAgIGV2ZW50cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZXZlbnQpIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgdGhpcyB0eXBlLlxuICAgICAgICBzZWxmWydfb24nICsgZXZlbnRdID0gW107XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDbGVhciBvdXQgYWxsIGV2ZW50cyBvZiBldmVyeSB0eXBlLlxuICAgICAgICB2YXIga2V5cyA9IE9iamVjdC5rZXlzKHNlbGYpO1xuICAgICAgICBmb3IgKGk9MDsgaTxrZXlzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKChrZXlzW2ldLmluZGV4T2YoJ19vbicpID09PSAwKSAmJiBBcnJheS5pc0FycmF5KHNlbGZba2V5c1tpXV0pKSB7XG4gICAgICAgICAgICBzZWxmW2tleXNbaV1dID0gW107XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMaXN0ZW4gdG8gYSBjdXN0b20gZXZlbnQgYW5kIHJlbW92ZSBpdCBvbmNlIGZpcmVkLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uY2U6IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5vbihldmVudCwgZm4sIGlkLCAxKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEVtaXQgYWxsIGV2ZW50cyBvZiBhIHNwZWNpZmljIHR5cGUgYW5kIHBhc3MgdGhlIHNvdW5kIGlkLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFNvdW5kIElELlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbXNnICAgTWVzc2FnZSB0byBnbyB3aXRoIGV2ZW50LlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2VtaXQ6IGZ1bmN0aW9uKGV2ZW50LCBpZCwgbXNnKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGV2ZW50IHN0b3JlIGFuZCBmaXJlIGFsbCBmdW5jdGlvbnMuXG4gICAgICBmb3IgKHZhciBpPWV2ZW50cy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIC8vIE9ubHkgZmlyZSB0aGUgbGlzdGVuZXIgaWYgdGhlIGNvcnJlY3QgSUQgaXMgdXNlZC5cbiAgICAgICAgaWYgKCFldmVudHNbaV0uaWQgfHwgZXZlbnRzW2ldLmlkID09PSBpZCB8fCBldmVudCA9PT0gJ2xvYWQnKSB7XG4gICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbihmbikge1xuICAgICAgICAgICAgZm4uY2FsbCh0aGlzLCBpZCwgbXNnKTtcbiAgICAgICAgICB9LmJpbmQoc2VsZiwgZXZlbnRzW2ldLmZuKSwgMCk7XG5cbiAgICAgICAgICAvLyBJZiB0aGlzIGV2ZW50IHdhcyBzZXR1cCB3aXRoIGBvbmNlYCwgcmVtb3ZlIGl0LlxuICAgICAgICAgIGlmIChldmVudHNbaV0ub25jZSkge1xuICAgICAgICAgICAgc2VsZi5vZmYoZXZlbnQsIGV2ZW50c1tpXS5mbiwgZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUGFzcyB0aGUgZXZlbnQgdHlwZSBpbnRvIGxvYWQgcXVldWUgc28gdGhhdCBpdCBjYW4gY29udGludWUgc3RlcHBpbmcuXG4gICAgICBzZWxmLl9sb2FkUXVldWUoZXZlbnQpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUXVldWUgb2YgYWN0aW9ucyBpbml0aWF0ZWQgYmVmb3JlIHRoZSBzb3VuZCBoYXMgbG9hZGVkLlxuICAgICAqIFRoZXNlIHdpbGwgYmUgY2FsbGVkIGluIHNlcXVlbmNlLCB3aXRoIHRoZSBuZXh0IG9ubHkgZmlyaW5nXG4gICAgICogYWZ0ZXIgdGhlIHByZXZpb3VzIGhhcyBmaW5pc2hlZCBleGVjdXRpbmcgKGV2ZW4gaWYgYXN5bmMgbGlrZSBwbGF5KS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9sb2FkUXVldWU6IGZ1bmN0aW9uKGV2ZW50KSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmIChzZWxmLl9xdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIHZhciB0YXNrID0gc2VsZi5fcXVldWVbMF07XG5cbiAgICAgICAgLy8gUmVtb3ZlIHRoaXMgdGFzayBpZiBhIG1hdGNoaW5nIGV2ZW50IHdhcyBwYXNzZWQuXG4gICAgICAgIGlmICh0YXNrLmV2ZW50ID09PSBldmVudCkge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnNoaWZ0KCk7XG4gICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHRhc2sgaWYgbm8gZXZlbnQgdHlwZSBpcyBwYXNzZWQuXG4gICAgICAgIGlmICghZXZlbnQpIHtcbiAgICAgICAgICB0YXNrLmFjdGlvbigpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBGaXJlZCB3aGVuIHBsYXliYWNrIGVuZHMgYXQgdGhlIGVuZCBvZiB0aGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFRoZSBzb3VuZCBvYmplY3QgdG8gd29yayB3aXRoLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2VuZGVkOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHNwcml0ZSA9IHNvdW5kLl9zcHJpdGU7XG5cbiAgICAgIC8vIElmIHdlIGFyZSB1c2luZyBJRSBhbmQgdGhlcmUgd2FzIG5ldHdvcmsgbGF0ZW5jeSB3ZSBtYXkgYmUgY2xpcHBpbmdcbiAgICAgIC8vIGF1ZGlvIGJlZm9yZSBpdCBjb21wbGV0ZXMgcGxheWluZy4gTGV0cyBjaGVjayB0aGUgbm9kZSB0byBtYWtlIHN1cmUgaXRcbiAgICAgIC8vIGJlbGlldmVzIGl0IGhhcyBjb21wbGV0ZWQsIGJlZm9yZSBlbmRpbmcgdGhlIHBsYXliYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUucGF1c2VkICYmICFzb3VuZC5fbm9kZS5lbmRlZCAmJiBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA8IHNvdW5kLl9zdG9wKSB7XG4gICAgICAgIHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIDEwMCk7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBTaG91bGQgdGhpcyBzb3VuZCBsb29wP1xuICAgICAgdmFyIGxvb3AgPSAhIShzb3VuZC5fbG9vcCB8fCBzZWxmLl9zcHJpdGVbc3ByaXRlXVsyXSk7XG5cbiAgICAgIC8vIEZpcmUgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgc2VsZi5fZW1pdCgnZW5kJywgc291bmQuX2lkKTtcblxuICAgICAgLy8gUmVzdGFydCB0aGUgcGxheWJhY2sgZm9yIEhUTUw1IEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIGxvb3ApIHtcbiAgICAgICAgc2VsZi5zdG9wKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZXN0YXJ0IHRoaXMgdGltZXIgaWYgb24gYSBXZWIgQXVkaW8gbG9vcC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcblxuICAgICAgICB2YXIgdGltZW91dCA9ICgoc291bmQuX3N0b3AgLSBzb3VuZC5fc3RhcnQpICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG4gICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE1hcmsgdGhlIG5vZGUgYXMgcGF1c2VkLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmICFsb29wKSB7XG4gICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG5cbiAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcblxuICAgICAgICAvLyBBdHRlbXB0IHRvIGF1dG8tc3VzcGVuZCBBdWRpb0NvbnRleHQgaWYgbm8gc291bmRzIGFyZSBzdGlsbCBwbGF5aW5nLlxuICAgICAgICBIb3dsZXIuX2F1dG9TdXNwZW5kKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFdoZW4gdXNpbmcgYSBzcHJpdGUsIGVuZCB0aGUgdHJhY2suXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmICFsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2xlYXIgdGhlIGVuZCB0aW1lciBmb3IgYSBzb3VuZCBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9jbGVhclRpbWVyOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkXSkge1xuICAgICAgICAvLyBDbGVhciB0aGUgdGltZW91dCBvciByZW1vdmUgdGhlIGVuZGVkIGxpc3RlbmVyLlxuICAgICAgICBpZiAodHlwZW9mIHNlbGYuX2VuZFRpbWVyc1tpZF0gIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fZW5kVGltZXJzW2lkXSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW2lkXSwgZmFsc2UpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGRlbGV0ZSBzZWxmLl9lbmRUaW1lcnNbaWRdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIHRoZSBzb3VuZCBpZGVudGlmaWVkIGJ5IHRoaXMgSUQsIG9yIHJldHVybiBudWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgU291bmQgSURcbiAgICAgKiBAcmV0dXJuIHtPYmplY3R9ICAgIFNvdW5kIG9iamVjdCBvciBudWxsLlxuICAgICAqL1xuICAgIF9zb3VuZEJ5SWQ6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBmaW5kIHRoZSBvbmUgd2l0aCB0aGlzIElELlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoaWQgPT09IHNlbGYuX3NvdW5kc1tpXS5faWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fc291bmRzW2ldO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBudWxsO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gYW4gaW5hY3RpdmUgc291bmQgZnJvbSB0aGUgcG9vbCBvciBjcmVhdGUgYSBuZXcgb25lLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfSBTb3VuZCBwbGF5YmFjayBvYmplY3QuXG4gICAgICovXG4gICAgX2luYWN0aXZlU291bmQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBzZWxmLl9kcmFpbigpO1xuXG4gICAgICAvLyBGaW5kIHRoZSBmaXJzdCBpbmFjdGl2ZSBub2RlIHRvIHJlY3ljbGUuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXS5yZXNldCgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGluYWN0aXZlIG5vZGUgd2FzIGZvdW5kLCBjcmVhdGUgYSBuZXcgb25lLlxuICAgICAgcmV0dXJuIG5ldyBTb3VuZChzZWxmKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRHJhaW4gZXhjZXNzIGluYWN0aXZlIHNvdW5kcyBmcm9tIHRoZSBwb29sLlxuICAgICAqL1xuICAgIF9kcmFpbjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgbGltaXQgPSBzZWxmLl9wb29sO1xuICAgICAgdmFyIGNudCA9IDA7XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIElmIHRoZXJlIGFyZSBsZXNzIHNvdW5kcyB0aGFuIHRoZSBtYXggcG9vbCBzaXplLCB3ZSBhcmUgZG9uZS5cbiAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoIDwgbGltaXQpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBDb3VudCB0aGUgbnVtYmVyIG9mIGluYWN0aXZlIHNvdW5kcy5cbiAgICAgIGZvciAoaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIGNudCsrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSBleGNlc3MgaW5hY3RpdmUgc291bmRzLCBnb2luZyBpbiByZXZlcnNlIG9yZGVyLlxuICAgICAgZm9yIChpPXNlbGYuX3NvdW5kcy5sZW5ndGggLSAxOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgaWYgKGNudCA8PSBsaW1pdCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgLy8gRGlzY29ubmVjdCB0aGUgYXVkaW8gc291cmNlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvLlxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzZWxmLl9zb3VuZHNbaV0uX25vZGUpIHtcbiAgICAgICAgICAgIHNlbGYuX3NvdW5kc1tpXS5fbm9kZS5kaXNjb25uZWN0KDApO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFJlbW92ZSBzb3VuZHMgdW50aWwgd2UgaGF2ZSB0aGUgcG9vbCBzaXplLlxuICAgICAgICAgIHNlbGYuX3NvdW5kcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgY250LS07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFsbCBJRCdzIGZyb20gdGhlIHNvdW5kcyBwb29sLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgT25seSByZXR1cm4gb25lIElEIGlmIG9uZSBpcyBwYXNzZWQuXG4gICAgICogQHJldHVybiB7QXJyYXl9ICAgIEFycmF5IG9mIElEcy5cbiAgICAgKi9cbiAgICBfZ2V0U291bmRJZHM6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHZhciBpZHMgPSBbXTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlkcy5wdXNoKHNlbGYuX3NvdW5kc1tpXS5faWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGlkcztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBbaWRdO1xuICAgICAgfVxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBzb3VuZCBiYWNrIGludG8gdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFRoZSBzb3VuZCBvYmplY3QgdG8gd29yayB3aXRoLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX3JlZnJlc2hCdWZmZXI6IGZ1bmN0aW9uKHNvdW5kKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBidWZmZXIgc291cmNlIGZvciBwbGF5YmFjay5cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSA9IEhvd2xlci5jdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuYnVmZmVyID0gY2FjaGVbc2VsZi5fc3JjXTtcblxuICAgICAgLy8gQ29ubmVjdCB0byB0aGUgY29ycmVjdCBub2RlLlxuICAgICAgaWYgKHNvdW5kLl9wYW5uZXIpIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX3Bhbm5lcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuY29ubmVjdChzb3VuZC5fbm9kZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNldHVwIGxvb3BpbmcgYW5kIHBsYXliYWNrIHJhdGUuXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IHNvdW5kLl9sb29wO1xuICAgICAgaWYgKHNvdW5kLl9sb29wKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wU3RhcnQgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BFbmQgPSBzb3VuZC5fc3RvcCB8fCAwO1xuICAgICAgfVxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcmF0ZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQcmV2ZW50IG1lbW9yeSBsZWFrcyBieSBjbGVhbmluZyB1cCB0aGUgYnVmZmVyIHNvdXJjZSBhZnRlciBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG5vZGUgU291bmQncyBhdWRpbyBub2RlIGNvbnRhaW5pbmcgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYW5CdWZmZXI6IGZ1bmN0aW9uKG5vZGUpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpc0lPUyA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnZlbmRvci5pbmRleE9mKCdBcHBsZScpID49IDA7XG5cbiAgICAgIGlmICghbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmIChIb3dsZXIuX3NjcmF0Y2hCdWZmZXIgJiYgbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgbm9kZS5idWZmZXJTb3VyY2Uub25lbmRlZCA9IG51bGw7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgIGlmIChpc0lPUykge1xuICAgICAgICAgIHRyeSB7IG5vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IEhvd2xlci5fc2NyYXRjaEJ1ZmZlcjsgfSBjYXRjaChlKSB7fVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBub2RlLmJ1ZmZlclNvdXJjZSA9IG51bGw7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTZXQgdGhlIHNvdXJjZSB0byBhIDAtc2Vjb25kIHNpbGVuY2UgdG8gc3RvcCBhbnkgZG93bmxvYWRpbmcgKGV4Y2VwdCBpbiBJRSkuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIEF1ZGlvIG5vZGUgdG8gY2xlYXIuXG4gICAgICovXG4gICAgX2NsZWFyU291bmQ6IGZ1bmN0aW9uKG5vZGUpIHtcbiAgICAgIHZhciBjaGVja0lFID0gL01TSUUgfFRyaWRlbnRcXC8vLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50KTtcbiAgICAgIGlmICghY2hlY2tJRSkge1xuICAgICAgICBub2RlLnNyYyA9ICdkYXRhOmF1ZGlvL3dhdjtiYXNlNjQsVWtsR1JpZ0FBQUJYUVZaRlptMTBJQklBQUFBQkFBRUFSS3dBQUloWUFRQUNBQkFBQUFCa1lYUmhBZ0FBQUFFQSc7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIC8qKiBTaW5nbGUgU291bmQgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogU2V0dXAgdGhlIHNvdW5kIG9iamVjdCwgd2hpY2ggZWFjaCBub2RlIGF0dGFjaGVkIHRvIGEgSG93bCBncm91cCBpcyBjb250YWluZWQgaW4uXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBob3dsIFRoZSBIb3dsIHBhcmVudCBncm91cC5cbiAgICovXG4gIHZhciBTb3VuZCA9IGZ1bmN0aW9uKGhvd2wpIHtcbiAgICB0aGlzLl9wYXJlbnQgPSBob3dsO1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBTb3VuZC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSBhIG5ldyBTb3VuZCBvYmplY3QuXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBTZXR1cCB0aGUgZGVmYXVsdCBwYXJhbWV0ZXJzLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIHVuaXF1ZSBJRCBmb3IgdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX2lkID0gKytIb3dsZXIuX2NvdW50ZXI7XG5cbiAgICAgIC8vIEFkZCBpdHNlbGYgdG8gdGhlIHBhcmVudCdzIHBvb2wuXG4gICAgICBwYXJlbnQuX3NvdW5kcy5wdXNoKHNlbGYpO1xuXG4gICAgICAvLyBDcmVhdGUgdGhlIG5ldyBub2RlLlxuICAgICAgc2VsZi5jcmVhdGUoKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENyZWF0ZSBhbmQgc2V0dXAgYSBuZXcgc291bmQgb2JqZWN0LCB3aGV0aGVyIEhUTUw1IEF1ZGlvIG9yIFdlYiBBdWRpby5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICBjcmVhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcbiAgICAgIHZhciB2b2x1bWUgPSAoSG93bGVyLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCB8fCBzZWxmLl9wYXJlbnQuX211dGVkKSA/IDAgOiBzZWxmLl92b2x1bWU7XG5cbiAgICAgIGlmIChwYXJlbnQuX3dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIENyZWF0ZSB0aGUgZ2FpbiBub2RlIGZvciBjb250cm9sbGluZyB2b2x1bWUgKHRoZSBzb3VyY2Ugd2lsbCBjb25uZWN0IHRvIHRoaXMpLlxuICAgICAgICBzZWxmLl9ub2RlID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4gPT09ICd1bmRlZmluZWQnKSA/IEhvd2xlci5jdHguY3JlYXRlR2Fpbk5vZGUoKSA6IEhvd2xlci5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzZWxmLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc2VsZi5fbm9kZS5wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLl9ub2RlLmNvbm5lY3QoSG93bGVyLm1hc3RlckdhaW4pO1xuICAgICAgfSBlbHNlIGlmICghSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgLy8gR2V0IGFuIHVubG9ja2VkIEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLlxuICAgICAgICBzZWxmLl9ub2RlID0gSG93bGVyLl9vYnRhaW5IdG1sNUF1ZGlvKCk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciBlcnJvcnMgKGh0dHA6Ly9kZXYudzMub3JnL2h0bWw1L3NwZWMtYXV0aG9yLXZpZXcvc3BlYy5odG1sI21lZGlhZXJyb3IpLlxuICAgICAgICBzZWxmLl9lcnJvckZuID0gc2VsZi5fZXJyb3JMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgJ2NhbnBsYXl0aHJvdWdoJyBldmVudCB0byBsZXQgdXMga25vdyB0aGUgc291bmQgaXMgcmVhZHkuXG4gICAgICAgIHNlbGYuX2xvYWRGbiA9IHNlbGYuX2xvYWRMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgdGhlICdlbmRlZCcgZXZlbnQgb24gdGhlIHNvdW5kIHRvIGFjY291bnQgZm9yIGVkZ2UtY2FzZSB3aGVyZVxuICAgICAgICAvLyBhIGZpbml0ZSBzb3VuZCBoYXMgYSBkdXJhdGlvbiBvZiBJbmZpbml0eS5cbiAgICAgICAgc2VsZi5fZW5kRm4gPSBzZWxmLl9lbmRMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBTZXR1cCB0aGUgbmV3IGF1ZGlvIG5vZGUuXG4gICAgICAgIHNlbGYuX25vZGUuc3JjID0gcGFyZW50Ll9zcmM7XG4gICAgICAgIHNlbGYuX25vZGUucHJlbG9hZCA9IHBhcmVudC5fcHJlbG9hZCA9PT0gdHJ1ZSA/ICdhdXRvJyA6IHBhcmVudC5fcHJlbG9hZDtcbiAgICAgICAgc2VsZi5fbm9kZS52b2x1bWUgPSB2b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG5cbiAgICAgICAgLy8gQmVnaW4gbG9hZGluZyB0aGUgc291cmNlLlxuICAgICAgICBzZWxmLl9ub2RlLmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJlc2V0IHRoZSBwYXJhbWV0ZXJzIG9mIHRoaXMgc291bmQgdG8gdGhlIG9yaWdpbmFsIHN0YXRlIChmb3IgcmVjeWNsZSkuXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgcmVzZXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUmVzZXQgYWxsIG9mIHRoZSBwYXJhbWV0ZXJzIG9mIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9tdXRlZCA9IHBhcmVudC5fbXV0ZWQ7XG4gICAgICBzZWxmLl9sb29wID0gcGFyZW50Ll9sb29wO1xuICAgICAgc2VsZi5fdm9sdW1lID0gcGFyZW50Ll92b2x1bWU7XG4gICAgICBzZWxmLl9yYXRlID0gcGFyZW50Ll9yYXRlO1xuICAgICAgc2VsZi5fc2VlayA9IDA7XG4gICAgICBzZWxmLl9yYXRlU2VlayA9IDA7XG4gICAgICBzZWxmLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fZW5kZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgIC8vIEdlbmVyYXRlIGEgbmV3IElEIHNvIHRoYXQgaXQgaXNuJ3QgY29uZnVzZWQgd2l0aCB0aGUgcHJldmlvdXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gZXJyb3IgbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2Vycm9yTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBGaXJlIGFuIGVycm9yIGV2ZW50IGFuZCBwYXNzIGJhY2sgdGhlIGNvZGUuXG4gICAgICBzZWxmLl9wYXJlbnQuX2VtaXQoJ2xvYWRlcnJvcicsIHNlbGYuX2lkLCBzZWxmLl9ub2RlLmVycm9yID8gc2VsZi5fbm9kZS5lcnJvci5jb2RlIDogMCk7XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzZWxmLl9lcnJvckZuLCBmYWxzZSk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGNhbnBsYXl0aHJvdWdoIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9sb2FkTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICBwYXJlbnQuX2R1cmF0aW9uID0gTWF0aC5jZWlsKHNlbGYuX25vZGUuZHVyYXRpb24gKiAxMCkgLyAxMDtcblxuICAgICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgICAgaWYgKE9iamVjdC5rZXlzKHBhcmVudC5fc3ByaXRlKS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgcGFyZW50Ll9zcHJpdGUgPSB7X19kZWZhdWx0OiBbMCwgcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDBdfTtcbiAgICAgIH1cblxuICAgICAgaWYgKHBhcmVudC5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICAgIHBhcmVudC5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgICAgcGFyZW50Ll9lbWl0KCdsb2FkJyk7XG4gICAgICAgIHBhcmVudC5fbG9hZFF1ZXVlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc2VsZi5fbG9hZEZuLCBmYWxzZSk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVuZGVkIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lbmRMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBPbmx5IGhhbmRsZSB0aGUgYGVuZGVkYGAgZXZlbnQgaWYgdGhlIGR1cmF0aW9uIGlzIEluZmluaXR5LlxuICAgICAgaWYgKHBhcmVudC5fZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFyZW50IGR1cmF0aW9uIHRvIG1hdGNoIHRoZSByZWFsIGF1ZGlvIGR1cmF0aW9uLlxuICAgICAgICAvLyBSb3VuZCB1cCB0aGUgZHVyYXRpb24gdG8gYWNjb3VudCBmb3IgdGhlIGxvd2VyIHByZWNpc2lvbiBpbiBIVE1MNSBBdWRpby5cbiAgICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgICAgLy8gVXBkYXRlIHRoZSBzcHJpdGUgdGhhdCBjb3JyZXNwb25kcyB0byB0aGUgcmVhbCBkdXJhdGlvbi5cbiAgICAgICAgaWYgKHBhcmVudC5fc3ByaXRlLl9fZGVmYXVsdFsxXSA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICBwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPSBwYXJlbnQuX2R1cmF0aW9uICogMTAwMDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJ1biB0aGUgcmVndWxhciBlbmRlZCBtZXRob2QuXG4gICAgICAgIHBhcmVudC5fZW5kZWQoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lciBzaW5jZSB0aGUgZHVyYXRpb24gaXMgbm93IGNvcnJlY3QuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kRm4sIGZhbHNlKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqIEhlbHBlciBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIHZhciBjYWNoZSA9IHt9O1xuXG4gIC8qKlxuICAgKiBCdWZmZXIgYSBzb3VuZCBmcm9tIFVSTCwgRGF0YSBVUkkgb3IgY2FjaGUgYW5kIGRlY29kZSB0byBhdWRpbyBzb3VyY2UgKFdlYiBBdWRpbyBBUEkpLlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqL1xuICB2YXIgbG9hZEJ1ZmZlciA9IGZ1bmN0aW9uKHNlbGYpIHtcbiAgICB2YXIgdXJsID0gc2VsZi5fc3JjO1xuXG4gICAgLy8gQ2hlY2sgaWYgdGhlIGJ1ZmZlciBoYXMgYWxyZWFkeSBiZWVuIGNhY2hlZCBhbmQgdXNlIGl0IGluc3RlYWQuXG4gICAgaWYgKGNhY2hlW3VybF0pIHtcbiAgICAgIC8vIFNldCB0aGUgZHVyYXRpb24gZnJvbSB0aGUgY2FjaGUuXG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IGNhY2hlW3VybF0uZHVyYXRpb247XG5cbiAgICAgIC8vIExvYWQgdGhlIHNvdW5kIGludG8gdGhpcyBIb3dsLlxuICAgICAgbG9hZFNvdW5kKHNlbGYpO1xuXG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKC9eZGF0YTpbXjtdKztiYXNlNjQsLy50ZXN0KHVybCkpIHtcbiAgICAgIC8vIERlY29kZSB0aGUgYmFzZTY0IGRhdGEgVVJJIHdpdGhvdXQgWEhSLCBzaW5jZSBzb21lIGJyb3dzZXJzIGRvbid0IHN1cHBvcnQgaXQuXG4gICAgICB2YXIgZGF0YSA9IGF0b2IodXJsLnNwbGl0KCcsJylbMV0pO1xuICAgICAgdmFyIGRhdGFWaWV3ID0gbmV3IFVpbnQ4QXJyYXkoZGF0YS5sZW5ndGgpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGRhdGEubGVuZ3RoOyArK2kpIHtcbiAgICAgICAgZGF0YVZpZXdbaV0gPSBkYXRhLmNoYXJDb2RlQXQoaSk7XG4gICAgICB9XG5cbiAgICAgIGRlY29kZUF1ZGlvRGF0YShkYXRhVmlldy5idWZmZXIsIHNlbGYpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMb2FkIHRoZSBidWZmZXIgZnJvbSB0aGUgVVJMLlxuICAgICAgdmFyIHhociA9IG5ldyBYTUxIdHRwUmVxdWVzdCgpO1xuICAgICAgeGhyLm9wZW4oc2VsZi5feGhyLm1ldGhvZCwgdXJsLCB0cnVlKTtcbiAgICAgIHhoci53aXRoQ3JlZGVudGlhbHMgPSBzZWxmLl94aHIud2l0aENyZWRlbnRpYWxzO1xuICAgICAgeGhyLnJlc3BvbnNlVHlwZSA9ICdhcnJheWJ1ZmZlcic7XG5cbiAgICAgIC8vIEFwcGx5IGFueSBjdXN0b20gaGVhZGVycyB0byB0aGUgcmVxdWVzdC5cbiAgICAgIGlmIChzZWxmLl94aHIuaGVhZGVycykge1xuICAgICAgICBPYmplY3Qua2V5cyhzZWxmLl94aHIuaGVhZGVycykuZm9yRWFjaChmdW5jdGlvbihrZXkpIHtcbiAgICAgICAgICB4aHIuc2V0UmVxdWVzdEhlYWRlcihrZXksIHNlbGYuX3hoci5oZWFkZXJzW2tleV0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgeGhyLm9ubG9hZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBNYWtlIHN1cmUgd2UgZ2V0IGEgc3VjY2Vzc2Z1bCByZXNwb25zZSBiYWNrLlxuICAgICAgICB2YXIgY29kZSA9ICh4aHIuc3RhdHVzICsgJycpWzBdO1xuICAgICAgICBpZiAoY29kZSAhPT0gJzAnICYmIGNvZGUgIT09ICcyJyAmJiBjb2RlICE9PSAnMycpIHtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnRmFpbGVkIGxvYWRpbmcgYXVkaW8gZmlsZSB3aXRoIHN0YXR1czogJyArIHhoci5zdGF0dXMgKyAnLicpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGRlY29kZUF1ZGlvRGF0YSh4aHIucmVzcG9uc2UsIHNlbGYpO1xuICAgICAgfTtcbiAgICAgIHhoci5vbmVycm9yID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIElmIHRoZXJlIGlzIGFuIGVycm9yLCBzd2l0Y2ggdG8gSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgICBzZWxmLl93ZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgICAgIGRlbGV0ZSBjYWNoZVt1cmxdO1xuICAgICAgICAgIHNlbGYubG9hZCgpO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc2FmZVhoclNlbmQoeGhyKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIFNlbmQgdGhlIFhIUiByZXF1ZXN0IHdyYXBwZWQgaW4gYSB0cnkvY2F0Y2guXG4gICAqIEBwYXJhbSAge09iamVjdH0geGhyIFhIUiB0byBzZW5kLlxuICAgKi9cbiAgdmFyIHNhZmVYaHJTZW5kID0gZnVuY3Rpb24oeGhyKSB7XG4gICAgdHJ5IHtcbiAgICAgIHhoci5zZW5kKCk7XG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgeGhyLm9uZXJyb3IoKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIERlY29kZSBhdWRpbyBkYXRhIGZyb20gYW4gYXJyYXkgYnVmZmVyLlxuICAgKiBAcGFyYW0gIHtBcnJheUJ1ZmZlcn0gYXJyYXlidWZmZXIgVGhlIGF1ZGlvIGRhdGEuXG4gICAqIEBwYXJhbSAge0hvd2x9ICAgICAgICBzZWxmXG4gICAqL1xuICB2YXIgZGVjb2RlQXVkaW9EYXRhID0gZnVuY3Rpb24oYXJyYXlidWZmZXIsIHNlbGYpIHtcbiAgICAvLyBGaXJlIGEgbG9hZCBlcnJvciBpZiBzb21ldGhpbmcgYnJva2UuXG4gICAgdmFyIGVycm9yID0gZnVuY3Rpb24oKSB7XG4gICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnRGVjb2RpbmcgYXVkaW8gZGF0YSBmYWlsZWQuJyk7XG4gICAgfTtcblxuICAgIC8vIExvYWQgdGhlIHNvdW5kIG9uIHN1Y2Nlc3MuXG4gICAgdmFyIHN1Y2Nlc3MgPSBmdW5jdGlvbihidWZmZXIpIHtcbiAgICAgIGlmIChidWZmZXIgJiYgc2VsZi5fc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY2FjaGVbc2VsZi5fc3JjXSA9IGJ1ZmZlcjtcbiAgICAgICAgbG9hZFNvdW5kKHNlbGYsIGJ1ZmZlcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBlcnJvcigpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICAvLyBEZWNvZGUgdGhlIGJ1ZmZlciBpbnRvIGFuIGF1ZGlvIHNvdXJjZS5cbiAgICBpZiAodHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhLmxlbmd0aCA9PT0gMSkge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIpLnRoZW4oc3VjY2VzcykuY2F0Y2goZXJyb3IpO1xuICAgIH0gZWxzZSB7XG4gICAgICBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YShhcnJheWJ1ZmZlciwgc3VjY2VzcywgZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBTb3VuZCBpcyBub3cgbG9hZGVkLCBzbyBmaW5pc2ggc2V0dGluZyBldmVyeXRoaW5nIHVwIGFuZCBmaXJlIHRoZSBsb2FkZWQgZXZlbnQuXG4gICAqIEBwYXJhbSAge0hvd2x9IHNlbGZcbiAgICogQHBhcmFtICB7T2JqZWN0fSBidWZmZXIgVGhlIGRlY29kZWQgYnVmZmVyIHNvdW5kIHNvdXJjZS5cbiAgICovXG4gIHZhciBsb2FkU291bmQgPSBmdW5jdGlvbihzZWxmLCBidWZmZXIpIHtcbiAgICAvLyBTZXQgdGhlIGR1cmF0aW9uLlxuICAgIGlmIChidWZmZXIgJiYgIXNlbGYuX2R1cmF0aW9uKSB7XG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IGJ1ZmZlci5kdXJhdGlvbjtcbiAgICB9XG5cbiAgICAvLyBTZXR1cCBhIHNwcml0ZSBpZiBub25lIGlzIGRlZmluZWQuXG4gICAgaWYgKE9iamVjdC5rZXlzKHNlbGYuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICBzZWxmLl9zcHJpdGUgPSB7X19kZWZhdWx0OiBbMCwgc2VsZi5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgfVxuXG4gICAgLy8gRmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICBzZWxmLl9lbWl0KCdsb2FkJyk7XG4gICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBhdWRpbyBjb250ZXh0IHdoZW4gYXZhaWxhYmxlLCBvciBzd2l0Y2ggdG8gSFRNTDUgQXVkaW8gbW9kZS5cbiAgICovXG4gIHZhciBzZXR1cEF1ZGlvQ29udGV4dCA9IGZ1bmN0aW9uKCkge1xuICAgIC8vIElmIHdlIGhhdmUgYWxyZWFkeSBkZXRlY3RlZCB0aGF0IFdlYiBBdWRpbyBpc24ndCBzdXBwb3J0ZWQsIGRvbid0IHJ1biB0aGlzIHN0ZXAgYWdhaW4uXG4gICAgaWYgKCFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHdlIGFyZSB1c2luZyBXZWIgQXVkaW8gYW5kIHNldHVwIHRoZSBBdWRpb0NvbnRleHQgaWYgd2UgYXJlLlxuICAgIHRyeSB7XG4gICAgICBpZiAodHlwZW9mIEF1ZGlvQ29udGV4dCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgSG93bGVyLmN0eCA9IG5ldyBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHdlYmtpdEF1ZGlvQ29udGV4dCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgSG93bGVyLmN0eCA9IG5ldyB3ZWJraXRBdWRpb0NvbnRleHQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSBjYXRjaChlKSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBhdWRpbyBjb250ZXh0IGNyZWF0aW9uIHN0aWxsIGZhaWxlZCwgc2V0IHVzaW5nIHdlYiBhdWRpbyB0byBmYWxzZS5cbiAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYSB3ZWJ2aWV3IGlzIGJlaW5nIHVzZWQgb24gaU9TOCBvciBlYXJsaWVyIChyYXRoZXIgdGhhbiB0aGUgYnJvd3NlcikuXG4gICAgLy8gSWYgaXQgaXMsIGRpc2FibGUgV2ViIEF1ZGlvIGFzIGl0IGNhdXNlcyBjcmFzaGluZy5cbiAgICB2YXIgaU9TID0gKC9pUChob25lfG9kfGFkKS8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci5wbGF0Zm9ybSkpO1xuICAgIHZhciBhcHBWZXJzaW9uID0gSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IuYXBwVmVyc2lvbi5tYXRjaCgvT1MgKFxcZCspXyhcXGQrKV8/KFxcZCspPy8pO1xuICAgIHZhciB2ZXJzaW9uID0gYXBwVmVyc2lvbiA/IHBhcnNlSW50KGFwcFZlcnNpb25bMV0sIDEwKSA6IG51bGw7XG4gICAgaWYgKGlPUyAmJiB2ZXJzaW9uICYmIHZlcnNpb24gPCA5KSB7XG4gICAgICB2YXIgc2FmYXJpID0gL3NhZmFyaS8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci51c2VyQWdlbnQudG9Mb3dlckNhc2UoKSk7XG4gICAgICBpZiAoSG93bGVyLl9uYXZpZ2F0b3IgJiYgIXNhZmFyaSkge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyZWF0ZSBhbmQgZXhwb3NlIHRoZSBtYXN0ZXIgR2Fpbk5vZGUgd2hlbiB1c2luZyBXZWIgQXVkaW8gKHVzZWZ1bCBmb3IgcGx1Z2lucyBvciBhZHZhbmNlZCB1c2FnZSkuXG4gICAgaWYgKEhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICBIb3dsZXIubWFzdGVyR2FpbiA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoSG93bGVyLl9tdXRlZCA/IDAgOiBIb3dsZXIuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5jb25uZWN0KEhvd2xlci5jdHguZGVzdGluYXRpb24pO1xuICAgIH1cblxuICAgIC8vIFJlLXJ1biB0aGUgc2V0dXAgb24gSG93bGVyLlxuICAgIEhvd2xlci5fc2V0dXAoKTtcbiAgfTtcblxuICAvLyBBZGQgc3VwcG9ydCBmb3IgQU1EIChBc3luY2hyb25vdXMgTW9kdWxlIERlZmluaXRpb24pIGxpYnJhcmllcyBzdWNoIGFzIHJlcXVpcmUuanMuXG4gIGlmICh0eXBlb2YgZGVmaW5lID09PSAnZnVuY3Rpb24nICYmIGRlZmluZS5hbWQpIHtcbiAgICBkZWZpbmUoW10sIGZ1bmN0aW9uKCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgSG93bGVyOiBIb3dsZXIsXG4gICAgICAgIEhvd2w6IEhvd2xcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICAvLyBBZGQgc3VwcG9ydCBmb3IgQ29tbW9uSlMgbGlicmFyaWVzIHN1Y2ggYXMgYnJvd3NlcmlmeS5cbiAgaWYgKHR5cGVvZiBleHBvcnRzICE9PSAndW5kZWZpbmVkJykge1xuICAgIGV4cG9ydHMuSG93bGVyID0gSG93bGVyO1xuICAgIGV4cG9ydHMuSG93bCA9IEhvd2w7XG4gIH1cblxuICAvLyBBZGQgdG8gZ2xvYmFsIGluIE5vZGUuanMgKGZvciB0ZXN0aW5nLCBldGMpLlxuICBpZiAodHlwZW9mIGdsb2JhbCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBnbG9iYWwuSG93bGVyR2xvYmFsID0gSG93bGVyR2xvYmFsO1xuICAgIGdsb2JhbC5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgZ2xvYmFsLkhvd2wgPSBIb3dsO1xuICAgIGdsb2JhbC5Tb3VuZCA9IFNvdW5kO1xuICB9IGVsc2UgaWYgKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnKSB7ICAvLyBEZWZpbmUgZ2xvYmFsbHkgaW4gY2FzZSBBTUQgaXMgbm90IGF2YWlsYWJsZSBvciB1bnVzZWQuXG4gICAgd2luZG93Lkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICB3aW5kb3cuSG93bGVyID0gSG93bGVyO1xuICAgIHdpbmRvdy5Ib3dsID0gSG93bDtcbiAgICB3aW5kb3cuU291bmQgPSBTb3VuZDtcbiAgfVxufSkoKTtcblxuXG4vKiFcbiAqICBTcGF0aWFsIFBsdWdpbiAtIEFkZHMgc3VwcG9ydCBmb3Igc3RlcmVvIGFuZCAzRCBhdWRpbyB3aGVyZSBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkLlxuICogIFxuICogIGhvd2xlci5qcyB2Mi4yLjRcbiAqICBob3dsZXJqcy5jb21cbiAqXG4gKiAgKGMpIDIwMTMtMjAyMCwgSmFtZXMgU2ltcHNvbiBvZiBHb2xkRmlyZSBTdHVkaW9zXG4gKiAgZ29sZGZpcmVzdHVkaW9zLmNvbVxuICpcbiAqICBNSVQgTGljZW5zZVxuICovXG5cbihmdW5jdGlvbigpIHtcblxuICAndXNlIHN0cmljdCc7XG5cbiAgLy8gU2V0dXAgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9wb3MgPSBbMCwgMCwgMF07XG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuX29yaWVudGF0aW9uID0gWzAsIDAsIC0xLCAwLCAxLCAwXTtcblxuICAvKiogR2xvYmFsIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEhlbHBlciBtZXRob2QgdG8gdXBkYXRlIHRoZSBzdGVyZW8gcGFubmluZyBwb3NpdGlvbiBvZiBhbGwgY3VycmVudCBIb3dscy5cbiAgICogRnV0dXJlIEhvd2xzIHdpbGwgbm90IHVzZSB0aGlzIHZhbHVlIHVubGVzcyBleHBsaWNpdGx5IHNldC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBwYW4gQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHJldHVybiB7SG93bGVyL051bWJlcn0gICAgIFNlbGYgb3IgY3VycmVudCBzdGVyZW8gcGFubmluZyB2YWx1ZS5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuc3RlcmVvID0gZnVuY3Rpb24ocGFuKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgSG93bHMgYW5kIHVwZGF0ZSB0aGVpciBzdGVyZW8gcGFubmluZy5cbiAgICBmb3IgKHZhciBpPXNlbGYuX2hvd2xzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgIHNlbGYuX2hvd2xzW2ldLnN0ZXJlbyhwYW4pO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBwb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIgaW4gM0QgY2FydGVzaWFuIHNwYWNlLiBTb3VuZHMgdXNpbmdcbiAgICogM0QgcG9zaXRpb24gd2lsbCBiZSByZWxhdGl2ZSB0byB0aGUgbGlzdGVuZXIncyBwb3NpdGlvbi5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4IFRoZSB4LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5IFRoZSB5LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6IFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHJldHVybiB7SG93bGVyL0FycmF5fSAgIFNlbGYgb3IgY3VycmVudCBsaXN0ZW5lciBwb3NpdGlvbi5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9wb3NbMl0gOiB6O1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25YLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWS5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblouc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1syXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnNldFBvc2l0aW9uKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBkaXJlY3Rpb24gdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nIGluIHRoZSAzRCBjYXJ0ZXNpYW4gc3BhY2UuXG4gICAqIEEgZnJvbnQgYW5kIHVwIHZlY3RvciBtdXN0IGJlIHByb3ZpZGVkLiBUaGUgZnJvbnQgaXMgdGhlIGRpcmVjdGlvbiB0aGVcbiAgICogZmFjZSBvZiB0aGUgbGlzdGVuZXIgaXMgcG9pbnRpbmcsIGFuZCB1cCBpcyB0aGUgZGlyZWN0aW9uIHRoZSB0b3Agb2YgdGhlXG4gICAqIGxpc3RlbmVyIGlzIHBvaW50aW5nLiBUaHVzLCB0aGVzZSB2YWx1ZXMgYXJlIGV4cGVjdGVkIHRvIGJlIGF0IHJpZ2h0IGFuZ2xlc1xuICAgKiBmcm9tIGVhY2ggb3RoZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogICBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geFVwIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHlVcCBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6VXAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBvcmllbnRhdGlvbiB2ZWN0b3JzLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5vcmllbnRhdGlvbiA9IGZ1bmN0aW9uKHgsIHksIHosIHhVcCwgeVVwLCB6VXApIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHZhciBvciA9IHNlbGYuX29yaWVudGF0aW9uO1xuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IG9yWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBvclsyXSA6IHo7XG4gICAgeFVwID0gKHR5cGVvZiB4VXAgIT09ICdudW1iZXInKSA/IG9yWzNdIDogeFVwO1xuICAgIHlVcCA9ICh0eXBlb2YgeVVwICE9PSAnbnVtYmVyJykgPyBvcls0XSA6IHlVcDtcbiAgICB6VXAgPSAodHlwZW9mIHpVcCAhPT0gJ251bWJlcicpID8gb3JbNV0gOiB6VXA7XG5cbiAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6LCB4VXAsIHlVcCwgelVwXTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFguc2V0VGFyZ2V0QXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRZLnNldFRhcmdldEF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWi5zZXRUYXJnZXRBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBYLnNldFRhcmdldEF0VGltZSh4VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWS5zZXRUYXJnZXRBdFRpbWUoeVVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFouc2V0VGFyZ2V0QXRUaW1lKHpVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHosIHhVcCwgeVVwLCB6VXApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gb3I7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqIEdyb3VwIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge0hvd2x9XG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5pbml0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbihvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IG8ub3JpZW50YXRpb24gfHwgWzEsIDAsIDBdO1xuICAgICAgc2VsZi5fc3RlcmVvID0gby5zdGVyZW8gfHwgbnVsbDtcbiAgICAgIHNlbGYuX3BvcyA9IG8ucG9zIHx8IG51bGw7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8uY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lSW5uZXJBbmdsZSA6IDM2MCxcbiAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJHYWluIDogMCxcbiAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiAnaW52ZXJzZScsXG4gICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogMTAwMDAsXG4gICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmluZ01vZGVsIDogJ0hSVEYnLFxuICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5yZWZEaXN0YW5jZSA6IDEsXG4gICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5yb2xsb2ZmRmFjdG9yIDogMVxuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgc2VsZi5fb25zdGVyZW8gPSBvLm9uc3RlcmVvID8gW3tmbjogby5vbnN0ZXJlb31dIDogW107XG4gICAgICBzZWxmLl9vbnBvcyA9IG8ub25wb3MgPyBbe2ZuOiBvLm9ucG9zfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ub3JpZW50YXRpb24gPSBvLm9ub3JpZW50YXRpb24gPyBbe2ZuOiBvLm9ub3JpZW50YXRpb259XSA6IFtdO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgcmV0dXJuIF9zdXBlci5jYWxsKHRoaXMsIG8pO1xuICAgIH07XG4gIH0pKEhvd2wucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBzdGVyZW8gcGFubmluZyBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGFsbCBpbiB0aGUgZ3JvdXAuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuICBBIHZhbHVlIG9mIC0xLjAgaXMgYWxsIHRoZSB3YXkgbGVmdCBhbmQgMS4wIGlzIGFsbCB0aGUgd2F5IHJpZ2h0LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzdGVyZW8gcGFubmluZyB2YWx1ZS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBzdGVyZW8gcGFuIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdzdGVyZW8nLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RlcmVvKHBhbiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZm9yIFBhbm5lclN0ZXJlb05vZGUgc3VwcG9ydCBhbmQgZmFsbGJhY2sgdG8gUGFubmVyTm9kZSBpZiBpdCBkb2Vzbid0IGV4aXN0LlxuICAgIHZhciBwYW5uZXJUeXBlID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lciA9PT0gJ3VuZGVmaW5lZCcpID8gJ3NwYXRpYWwnIDogJ3N0ZXJlbyc7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzdGVyZW8gcGFubmluZyBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzdGVyZW8gcGFubmluZyBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHBhbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fc3RlcmVvID0gcGFuO1xuICAgICAgICBzZWxmLl9wb3MgPSBbcGFuLCAwLCAwXTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9zdGVyZW87XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzdHJlbyBwYW5uaW5nIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3BhbiwgMCwgMF07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIElmIHdlIGFyZSBmYWxsaW5nIGJhY2ssIG1ha2Ugc3VyZSB0aGUgcGFubmluZ01vZGVsIGlzIGVxdWFscG93ZXIuXG4gICAgICAgICAgICBzb3VuZC5fcGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgPSAnZXF1YWxwb3dlcic7XG5cbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lciB8fCAhc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsIHBhbm5lclR5cGUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAocGFubmVyVHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUocGFuLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSgwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZSgwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHBhbiwgMCwgMCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucGFuLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnc3RlcmVvJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX3N0ZXJlbztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSAzRCBzcGF0aWFsIHBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UgZm9yIHRoaXMgc291bmQgb3IgZ3JvdXAgcmVsYXRpdmUgdG8gdGhlIGdsb2JhbCBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgIFRoZSB5LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgVGhlIHotcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvQXJyYXl9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCAzRCBzcGF0aWFsIHBvc2l0aW9uOiBbeCwgeSwgel0uXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5wb3MgPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBvc2l0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdwb3MnLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYucG9zKHgsIHksIHosIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyAwIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyAtMC41IDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBwb3NpdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9wb3M7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzcGF0aWFsIHBvc2l0aW9uIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9wb3MgPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lciB8fCBzb3VuZC5fcGFubmVyLnBhbikge1xuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24oeCwgeSwgeik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgncG9zJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX3BvcztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBkaXJlY3Rpb24gdGhlIGF1ZGlvIHNvdXJjZSBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIGNvb3JkaW5hdGVcbiAgICogc3BhY2UuIERlcGVuZGluZyBvbiBob3cgZGlyZWN0aW9uIHRoZSBzb3VuZCBpcywgYmFzZWQgb24gdGhlIGBjb25lYCBhdHRyaWJ1dGVzLFxuICAgKiBhIHNvdW5kIHBvaW50aW5nIGF3YXkgZnJvbSB0aGUgbGlzdGVuZXIgY2FuIGJlIHF1aWV0IG9yIHNpbGVudC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvQXJyYXl9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCAzRCBzcGF0aWFsIG9yaWVudGF0aW9uOiBbeCwgeSwgel0uXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5vcmllbnRhdGlvbiA9IGZ1bmN0aW9uKHgsIHksIHosIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugb3JpZW50YXRpb24gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ29yaWVudGF0aW9uJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLm9yaWVudGF0aW9uKHgsIHksIHosIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9vcmllbnRhdGlvblsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMl0gOiB6O1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzcGF0aWFsIG9yaWVudGF0aW9uIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fb3JpZW50YXRpb247XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzcGF0aWFsIG9yaWVudGF0aW9uIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6XTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBoYXZlIGEgcG9zaXRpb24gdG8gc2V0dXAgdGhlIG5vZGUgd2l0aC5cbiAgICAgICAgICAgICAgaWYgKCFzb3VuZC5fcG9zKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25ZLnNldFZhbHVlQXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWi5zZXRWYWx1ZUF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oeCwgeSwgeik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnb3JpZW50YXRpb24nLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fb3JpZW50YXRpb247XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcGFubmVyIG5vZGUncyBhdHRyaWJ1dGVzIGZvciBhIHNvdW5kIG9yIGdyb3VwIG9mIHNvdW5kcy5cbiAgICogVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbCB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAqICAgcGFubmVyQXR0cigpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3MgdmFsdWVzLlxuICAgKiAgIHBhbm5lckF0dHIoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgdmFsdWVzLlxuICAgKiAgIHBhbm5lckF0dHIobykgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICogICBwYW5uZXJBdHRyKG8sIGlkKSAtPiBTZXQncyB0aGUgdmFsdWVzIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICpcbiAgICogICBBdHRyaWJ1dGVzOlxuICAgKiAgICAgY29uZUlubmVyQW5nbGUgLSAoMzYwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIGFuIGFuZ2xlLCBpbiBkZWdyZWVzLFxuICAgKiAgICAgICAgICAgICAgICAgICAgICBpbnNpZGUgb2Ygd2hpY2ggdGhlcmUgd2lsbCBiZSBubyB2b2x1bWUgcmVkdWN0aW9uLlxuICAgKiAgICAgY29uZU91dGVyQW5nbGUgLSAoMzYwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIGFuIGFuZ2xlLCBpbiBkZWdyZWVzLFxuICAgKiAgICAgICAgICAgICAgICAgICAgICBvdXRzaWRlIG9mIHdoaWNoIHRoZSB2b2x1bWUgd2lsbCBiZSByZWR1Y2VkIHRvIGEgY29uc3RhbnQgdmFsdWUgb2YgYGNvbmVPdXRlckdhaW5gLlxuICAgKiAgICAgY29uZU91dGVyR2FpbiAtICgwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIHRoZSBnYWluIG91dHNpZGUgb2YgdGhlXG4gICAqICAgICAgICAgICAgICAgICAgICAgYGNvbmVPdXRlckFuZ2xlYC4gSXQgaXMgYSBsaW5lYXIgdmFsdWUgaW4gdGhlIHJhbmdlIGBbMCwgMV1gLlxuICAgKiAgICAgZGlzdGFuY2VNb2RlbCAtICgnaW52ZXJzZScgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyBhbGdvcml0aG0gdXNlZCB0byByZWR1Y2Ugdm9sdW1lIGFzIGF1ZGlvIG1vdmVzIGF3YXkgZnJvbVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGxpc3RlbmVyLiBDYW4gYmUgYGxpbmVhcmAsIGBpbnZlcnNlYCBvciBgZXhwb25lbnRpYWwuXG4gICAqICAgICBtYXhEaXN0YW5jZSAtICgxMDAwMCBieSBkZWZhdWx0KSBUaGUgbWF4aW11bSBkaXN0YW5jZSBiZXR3ZWVuIHNvdXJjZSBhbmQgbGlzdGVuZXIsIGFmdGVyIHdoaWNoIHRoZSB2b2x1bWVcbiAgICogICAgICAgICAgICAgICAgICAgd2lsbCBub3QgYmUgcmVkdWNlZCBhbnkgZnVydGhlci5cbiAgICogICAgIHJlZkRpc3RhbmNlIC0gKDEgYnkgZGVmYXVsdCkgQSByZWZlcmVuY2UgZGlzdGFuY2UgZm9yIHJlZHVjaW5nIHZvbHVtZSBhcyBzb3VyY2UgbW92ZXMgZnVydGhlciBmcm9tIHRoZSBsaXN0ZW5lci5cbiAgICogICAgICAgICAgICAgICAgICAgVGhpcyBpcyBzaW1wbHkgYSB2YXJpYWJsZSBvZiB0aGUgZGlzdGFuY2UgbW9kZWwgYW5kIGhhcyBhIGRpZmZlcmVudCBlZmZlY3QgZGVwZW5kaW5nIG9uIHdoaWNoIG1vZGVsXG4gICAqICAgICAgICAgICAgICAgICAgIGlzIHVzZWQgYW5kIHRoZSBzY2FsZSBvZiB5b3VyIGNvb3JkaW5hdGVzLiBHZW5lcmFsbHksIHZvbHVtZSB3aWxsIGJlIGVxdWFsIHRvIDEgYXQgdGhpcyBkaXN0YW5jZS5cbiAgICogICAgIHJvbGxvZmZGYWN0b3IgLSAoMSBieSBkZWZhdWx0KSBIb3cgcXVpY2tseSB0aGUgdm9sdW1lIHJlZHVjZXMgYXMgc291cmNlIG1vdmVzIGZyb20gbGlzdGVuZXIuIFRoaXMgaXMgc2ltcGx5IGFcbiAgICogICAgICAgICAgICAgICAgICAgICB2YXJpYWJsZSBvZiB0aGUgZGlzdGFuY2UgbW9kZWwgYW5kIGNhbiBiZSBpbiB0aGUgcmFuZ2Ugb2YgYFswLCAxXWAgd2l0aCBgbGluZWFyYCBhbmQgYFswLCBcdTIyMUVdYFxuICAgKiAgICAgICAgICAgICAgICAgICAgIHdpdGggYGludmVyc2VgIGFuZCBgZXhwb25lbnRpYWxgLlxuICAgKiAgICAgcGFubmluZ01vZGVsIC0gKCdIUlRGJyBieSBkZWZhdWx0KSBEZXRlcm1pbmVzIHdoaWNoIHNwYXRpYWxpemF0aW9uIGFsZ29yaXRobSBpcyB1c2VkIHRvIHBvc2l0aW9uIGF1ZGlvLlxuICAgKiAgICAgICAgICAgICAgICAgICAgIENhbiBiZSBgSFJURmAgb3IgYGVxdWFscG93ZXJgLlxuICAgKlxuICAgKiBAcmV0dXJuIHtIb3dsL09iamVjdH0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgcGFubmVyIGF0dHJpYnV0ZXMuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5wYW5uZXJBdHRyID0gZnVuY3Rpb24oKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgIHZhciBvLCBpZCwgc291bmQ7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICByZXR1cm4gc2VsZi5fcGFubmVyQXR0cjtcbiAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdvYmplY3QnKSB7XG4gICAgICAgIG8gPSBhcmdzWzBdO1xuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdSdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIGlmICghby5wYW5uZXJBdHRyKSB7XG4gICAgICAgICAgICBvLnBhbm5lckF0dHIgPSB7XG4gICAgICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiBvLmNvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogby5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyR2Fpbjogby5jb25lT3V0ZXJHYWluLFxuICAgICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiBvLmRpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgICAgIG1heERpc3RhbmNlOiBvLm1heERpc3RhbmNlLFxuICAgICAgICAgICAgICByZWZEaXN0YW5jZTogby5yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcm9sbG9mZkZhY3Rvcjogby5yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgICAgICBwYW5uaW5nTW9kZWw6IG8ucGFubmluZ01vZGVsXG4gICAgICAgICAgICB9O1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSB7XG4gICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgOiBzZWxmLl9jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSA6IHNlbGYuX2NvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lT3V0ZXJHYWluIDogc2VsZi5fY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIuZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuZGlzdGFuY2VNb2RlbCA6IHNlbGYuX2Rpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgOiBzZWxmLl9tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSA6IHNlbGYuX3JlZkRpc3RhbmNlLFxuICAgICAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yIDogc2VsZi5fcm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCA6IHNlbGYuX3Bhbm5pbmdNb2RlbFxuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKHBhcnNlSW50KGFyZ3NbMF0sIDEwKSk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9wYW5uZXJBdHRyIDogc2VsZi5fcGFubmVyQXR0cjtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICBvID0gYXJnc1swXTtcbiAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0aGUgdmFsdWVzIG9mIHRoZSBzcGVjaWZpZWQgc291bmRzLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIC8vIE1lcmdlIHRoZSBuZXcgdmFsdWVzIGludG8gdGhlIHNvdW5kLlxuICAgICAgICB2YXIgcGEgPSBzb3VuZC5fcGFubmVyQXR0cjtcbiAgICAgICAgcGEgPSB7XG4gICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiBwYS5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8uY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJBbmdsZSA6IHBhLmNvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJHYWluIDogcGEuY29uZU91dGVyR2FpbixcbiAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8uZGlzdGFuY2VNb2RlbCA6IHBhLmRpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ubWF4RGlzdGFuY2UgOiBwYS5tYXhEaXN0YW5jZSxcbiAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5yZWZEaXN0YW5jZSA6IHBhLnJlZkRpc3RhbmNlLFxuICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5yb2xsb2ZmRmFjdG9yIDogcGEucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6IHBhLnBhbm5pbmdNb2RlbFxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZSBpZiBvbmUgZG9lc24ndCBhbHJlYWR5IGV4aXN0LlxuICAgICAgICB2YXIgcGFubmVyID0gc291bmQuX3Bhbm5lcjtcbiAgICAgICAgaWYgKCFwYW5uZXIpIHtcbiAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgaWYgKCFzb3VuZC5fcG9zKSB7XG4gICAgICAgICAgICBzb3VuZC5fcG9zID0gc2VsZi5fcG9zIHx8IFswLCAwLCAtMC41XTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUuXG4gICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgcGFubmVyID0gc291bmQuX3Bhbm5lclxuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIHRoZSBwYW5uZXIgdmFsdWVzIG9yIGNyZWF0ZSBhIG5ldyBwYW5uZXIgaWYgbm9uZSBleGlzdHMuXG4gICAgICAgIHBhbm5lci5jb25lSW5uZXJBbmdsZSA9IHBhLmNvbmVJbm5lckFuZ2xlO1xuICAgICAgICBwYW5uZXIuY29uZU91dGVyQW5nbGUgPSBwYS5jb25lT3V0ZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckdhaW4gPSBwYS5jb25lT3V0ZXJHYWluO1xuICAgICAgICBwYW5uZXIuZGlzdGFuY2VNb2RlbCA9IHBhLmRpc3RhbmNlTW9kZWw7XG4gICAgICAgIHBhbm5lci5tYXhEaXN0YW5jZSA9IHBhLm1heERpc3RhbmNlO1xuICAgICAgICBwYW5uZXIucmVmRGlzdGFuY2UgPSBwYS5yZWZEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJvbGxvZmZGYWN0b3IgPSBwYS5yb2xsb2ZmRmFjdG9yO1xuICAgICAgICBwYW5uZXIucGFubmluZ01vZGVsID0gcGEucGFubmluZ01vZGVsO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBTaW5nbGUgU291bmQgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQWRkIG5ldyBwcm9wZXJ0aWVzIHRvIHRoZSBjb3JlIFNvdW5kIGluaXQuXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgQ29yZSBTb3VuZCBpbml0IG1ldGhvZC5cbiAgICogQHJldHVybiB7U291bmR9XG4gICAqL1xuICBTb3VuZC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIENvbXBsZXRlIGluaXRpbGl6YXRpb24gd2l0aCBob3dsZXIuanMgY29yZSBTb3VuZCdzIGluaXQgZnVuY3Rpb24uXG4gICAgICBfc3VwZXIuY2FsbCh0aGlzKTtcblxuICAgICAgLy8gSWYgYSBzdGVyZW8gb3IgcG9zaXRpb24gd2FzIHNwZWNpZmllZCwgc2V0IGl0IHVwLlxuICAgICAgaWYgKHNlbGYuX3N0ZXJlbykge1xuICAgICAgICBwYXJlbnQuc3RlcmVvKHNlbGYuX3N0ZXJlbyk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bvcykge1xuICAgICAgICBwYXJlbnQucG9zKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0sIHNlbGYuX2lkKTtcbiAgICAgIH1cbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUuaW5pdCk7XG5cbiAgLyoqXG4gICAqIE92ZXJyaWRlIHRoZSBTb3VuZC5yZXNldCBtZXRob2QgdG8gY2xlYW4gdXAgcHJvcGVydGllcyBmcm9tIHRoZSBzcGF0aWFsIHBsdWdpbi5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBTb3VuZCByZXNldCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLnJlc2V0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBzcGF0aWFsIHBsdWdpbiBwcm9wZXJ0aWVzIG9uIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IHBhcmVudC5fb3JpZW50YXRpb247XG4gICAgICBzZWxmLl9zdGVyZW8gPSBwYXJlbnQuX3N0ZXJlbztcbiAgICAgIHNlbGYuX3BvcyA9IHBhcmVudC5fcG9zO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHBhcmVudC5fcGFubmVyQXR0cjtcblxuICAgICAgLy8gSWYgYSBzdGVyZW8gb3IgcG9zaXRpb24gd2FzIHNwZWNpZmllZCwgc2V0IGl0IHVwLlxuICAgICAgaWYgKHNlbGYuX3N0ZXJlbykge1xuICAgICAgICBwYXJlbnQuc3RlcmVvKHNlbGYuX3N0ZXJlbyk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bvcykge1xuICAgICAgICBwYXJlbnQucG9zKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0sIHNlbGYuX2lkKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcGFubmVyKSB7XG4gICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIHBhbm5lci5cbiAgICAgICAgc2VsZi5fcGFubmVyLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgIHNlbGYuX3Bhbm5lciA9IHVuZGVmaW5lZDtcbiAgICAgICAgcGFyZW50Ll9yZWZyZXNoQnVmZmVyKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDb21wbGV0ZSByZXNldHRpbmcgb2YgdGhlIHNvdW5kLlxuICAgICAgcmV0dXJuIF9zdXBlci5jYWxsKHRoaXMpO1xuICAgIH07XG4gIH0pKFNvdW5kLnByb3RvdHlwZS5yZXNldCk7XG5cbiAgLyoqIEhlbHBlciBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgYW5kIHNhdmUgaXQgb24gdGhlIHNvdW5kLlxuICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgU3BlY2lmaWMgc291bmQgdG8gc2V0dXAgcGFubmluZyBvbi5cbiAgICogQHBhcmFtIHtTdHJpbmd9IHR5cGUgVHlwZSBvZiBwYW5uZXIgdG8gY3JlYXRlOiAnc3RlcmVvJyBvciAnc3BhdGlhbCcuXG4gICAqL1xuICB2YXIgc2V0dXBQYW5uZXIgPSBmdW5jdGlvbihzb3VuZCwgdHlwZSkge1xuICAgIHR5cGUgPSB0eXBlIHx8ICdzcGF0aWFsJztcblxuICAgIC8vIENyZWF0ZSB0aGUgbmV3IHBhbm5lciBub2RlLlxuICAgIGlmICh0eXBlID09PSAnc3BhdGlhbCcpIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVBhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lSW5uZXJBbmdsZSA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lT3V0ZXJBbmdsZSA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lT3V0ZXJHYWluID0gc291bmQuX3Bhbm5lckF0dHIuY29uZU91dGVyR2FpbjtcbiAgICAgIHNvdW5kLl9wYW5uZXIuZGlzdGFuY2VNb2RlbCA9IHNvdW5kLl9wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWw7XG4gICAgICBzb3VuZC5fcGFubmVyLm1heERpc3RhbmNlID0gc291bmQuX3Bhbm5lckF0dHIubWF4RGlzdGFuY2U7XG4gICAgICBzb3VuZC5fcGFubmVyLnJlZkRpc3RhbmNlID0gc291bmQuX3Bhbm5lckF0dHIucmVmRGlzdGFuY2U7XG4gICAgICBzb3VuZC5fcGFubmVyLnJvbGxvZmZGYWN0b3IgPSBzb3VuZC5fcGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW5uaW5nTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5wYW5uaW5nTW9kZWw7XG5cbiAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1syXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHNvdW5kLl9wb3NbMF0sIHNvdW5kLl9wb3NbMV0sIHNvdW5kLl9wb3NbMl0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRPcmllbnRhdGlvbihzb3VuZC5fb3JpZW50YXRpb25bMF0sIHNvdW5kLl9vcmllbnRhdGlvblsxXSwgc291bmQuX29yaWVudGF0aW9uWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgc291bmQuX3Bhbm5lciA9IEhvd2xlci5jdHguY3JlYXRlU3RlcmVvUGFubmVyKCk7XG4gICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fc3RlcmVvLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICB9XG5cbiAgICBzb3VuZC5fcGFubmVyLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuXG4gICAgLy8gVXBkYXRlIHRoZSBjb25uZWN0aW9ucy5cbiAgICBpZiAoIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgIHNvdW5kLl9wYXJlbnQucGF1c2Uoc291bmQuX2lkLCB0cnVlKS5wbGF5KHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgfVxuICB9O1xufSkoKTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgUkFQSUVSIGZyb20gJ0BkaW1mb3JnZS9yYXBpZXIzZC1jb21wYXQnO1xuaW1wb3J0IHtcbiAgRmlnaHRlclN0YXRlLFxuICBHYW1lTW9kZSxcbiAgR2FtZVNjcmVlbixcbiAgTG9iYnlTbmFwc2hvdCxcbiAgTWF0Y2hTdGF0cyxcbiAgT2JzdGFjbGVCb3gsXG4gIFJvb21NZW1iZXIsXG4gIFNlYWxJZCxcbiAgVGVjaG5pcXVlRGVmLFxuICBWZWMzLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEVMRU1FTlRfQ09MT1JTLCBmaW5kRXhhY3RUZWNobmlxdWUsIFNFQUxTLCBURUNITklRVUVTIH0gZnJvbSAnLi9zZWFscyc7XG5pbXBvcnQgeyBidWlsZFJ1aW5zQXJlbmEsIEFyZW5hRGF0YSB9IGZyb20gJy4vYXJlbmEnO1xuaW1wb3J0IHtcbiAgY3JlYXRlRmlnaHRlclZpc3VhbCxcbiAgRmlnaHRlclZpc3VhbCxcbiAgcHJlbG9hZE1vbmtNb2RlbCxcbiAgdHJpZ2dlclNlYWxQb3NlVmlzdWFsLFxuICB1cGRhdGVGaWdodGVyVmlzdWFsLFxufSBmcm9tICcuL2ZpZ2h0ZXInO1xuaW1wb3J0IHsgVmZ4TWFuYWdlciB9IGZyb20gJy4vdmZ4JztcbmltcG9ydCB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgZ2VuZXJhdGVSb29tQ29kZSwgUHJpdmF0ZVJvb21TZXNzaW9uIH0gZnJvbSAnLi9tdWx0aXBsYXllcic7XG5pbXBvcnQgeyBNYXJ0aWFsQWlDb250cm9sbGVyIH0gZnJvbSAnLi9haSc7XG5pbXBvcnQgeyBHYW1lVWkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7XG4gIGdlbmVyYXRlRGVmYXVsdFBsYXllck5hbWUsXG4gIGxvYWRQcm9maWxlLFxuICBzYW5pdGl6ZVBsYXllck5hbWUsXG4gIHNhdmVQcm9maWxlLFxufSBmcm9tICcuL3BsYXRmb3JtJztcblxuY29uc3QgRklYRURfRFQgPSAxIC8gNjA7XG5jb25zdCBHUkFWSVRZID0gMjQ7XG5jb25zdCBNT1ZFX1NQRUVEID0gOC40O1xuY29uc3QgREFTSF9TUEVFRCA9IDIwLjU7XG5jb25zdCBEQVNIX0RVUkFUSU9OID0gMC4yMjtcbmNvbnN0IERBU0hfQ09PTERPV04gPSAxLjg7XG5jb25zdCBKVU1QX1NQRUVEID0gOS44O1xuY29uc3QgU1BJUklUX1JFR0VOX1BFUl9TRUMgPSAxMS41O1xuY29uc3QgUExBWUVSX1JBRElVUyA9IDAuNTU7XG5jb25zdCBST1VORF9EVVJBVElPTiA9IDE4MDtcblxuZnVuY3Rpb24gY3JlYXRlRmlnaHRlclN0YXRlKGlkOiBzdHJpbmcsIG5hbWU6IHN0cmluZywgaXNMb2NhbDogYm9vbGVhbiwgc3Bhd246IFZlYzMsIHlhdzogbnVtYmVyKTogRmlnaHRlclN0YXRlIHtcbiAgcmV0dXJuIHtcbiAgICBpZCxcbiAgICBuYW1lLFxuICAgIGlzTG9jYWwsXG4gICAgcG9zOiB7IC4uLnNwYXduIH0sXG4gICAgdmVsOiB7IHg6IDAsIHk6IDAsIHo6IDAgfSxcbiAgICB5YXcsXG4gICAgcGl0Y2g6IDAuMTQsXG4gICAgaHA6IDEwMCxcbiAgICBtYXhIcDogMTAwLFxuICAgIHNwaXJpdDogMTAwLFxuICAgIG1heFNwaXJpdDogMTAwLFxuICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgIGRhc2hUaW1lcjogMCxcbiAgICBkYXNoQ29vbGRvd246IDAsXG4gICAgZGFzaERpcjogeyB4OiAwLCB5OiAwLCB6OiAtMSB9LFxuICAgIHNoaWVsZFRpbWVyOiAwLFxuICAgIHNsb3dUaW1lcjogMCxcbiAgICBzdHVuVGltZXI6IDAsXG4gICAgY2FzdEFuaW1UaW1lcjogMCxcbiAgICBjYXN0RWxlbWVudDogbnVsbCxcbiAgICBoaXRGbGFzaDogMCxcbiAgICBhbGl2ZTogdHJ1ZSxcbiAgICBzZWFsUXVldWU6IFtdLFxuICB9O1xufVxuXG5jbGFzcyBTb21icmFTZWxsb3NHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwcml2YXRlIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHJpdmF0ZSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgYWNjdW11bGF0b3IgPSAwO1xuXG4gIHByaXZhdGUgcmFwaWVyV29ybGQhOiBSQVBJRVIuV29ybGQ7XG4gIHByaXZhdGUgYXJlbmEhOiBBcmVuYURhdGE7XG4gIHByaXZhdGUgdmZ4OiBWZnhNYW5hZ2VyO1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgdWk6IEdhbWVVaTtcbiAgcHJpdmF0ZSBhaSA9IG5ldyBNYXJ0aWFsQWlDb250cm9sbGVyKCk7XG4gIHByaXZhdGUgcm9vbVNlc3Npb246IFByaXZhdGVSb29tU2Vzc2lvbiB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdhaSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcm91bmRUaW1lID0gUk9VTkRfRFVSQVRJT047XG4gIHByaXZhdGUgdGl0bGVPcmJpdEFuZ2xlID0gMC4zNTtcbiAgcHJpdmF0ZSBuZXRTeW5jQWNjdW0gPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZSA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIGRlZmF1bHRQbGF5ZXJOYW1lID0gZ2VuZXJhdGVEZWZhdWx0UGxheWVyTmFtZSgpO1xuICBwcml2YXRlIHBsYXllck5hbWUgPSAnJztcblxuICBwcml2YXRlIHBsYXllcjogRmlnaHRlclN0YXRlO1xuICBwcml2YXRlIHJpdmFsOiBGaWdodGVyU3RhdGU7XG4gIHByaXZhdGUgcGxheWVyVmlzITogRmlnaHRlclZpc3VhbDtcbiAgcHJpdmF0ZSByaXZhbFZpcyE6IEZpZ2h0ZXJWaXN1YWw7XG5cbiAgcHJpdmF0ZSBzdGF0czogTWF0Y2hTdGF0cyA9IHtcbiAgICBkYW1hZ2VEZWFsdDogMCxcbiAgICB0ZWNobmlxdWVzQ2FzdDogMCxcbiAgICBzZWFsc1dvdmVuOiAwLFxuICAgIHdpbnM6IDAsXG4gICAgcml2YWxXaW5zOiAwLFxuICB9O1xuXG4gIC8vIElucHV0IHN0YXRlXG4gIHByaXZhdGUga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHBvaW50ZXJMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwb2ludGVyTG9ja0lnbm9yZVVudGlsID0gMDtcbiAgcHJpdmF0ZSBwb2ludGVyTG9ja1NraXBFdmVudHMgPSAwO1xuICBwcml2YXRlIG1vdXNlRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0TW91c2VYID0gMDtcbiAgcHJpdmF0ZSBsYXN0TW91c2VZID0gMDtcbiAgcHJpdmF0ZSBnYW1lcGFkU3RpY2tBcm1lZCA9IG5ldyBNYXA8bnVtYmVyLCB7IGxlZnQ6IGJvb2xlYW47IHJpZ2h0OiBib29sZWFuIH0+KCk7XG4gIHByaXZhdGUgY2FtWWF3ID0gTWF0aC5QSTsgLy8gRmFjaW5nIC1aIChub3J0aCB0b3dhcmQgcml2YWwgJiB0ZW1wbGUgYXJjaHdheSlcbiAgcHJpdmF0ZSBjYW1QaXRjaCA9IDAuMjQ7XG4gIHByaXZhdGUgY2FtUG9zU21vb3RoID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgNC4yLCAyMC41KTtcbiAgcHJpdmF0ZSBjYW1Mb29rU21vb3RoID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMS41LCAwKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7IGNhbnZhczogdGhpcy5jYW52YXMsIGFudGlhbGlhczogdHJ1ZSB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3aW5kb3cuaW5uZXJXaWR0aCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDg7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHgxZjFjMmIpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZ0V4cDIoMHgyODIzMzQsIDAuMDExNSk7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSg1Niwgd2luZG93LmlubmVyV2lkdGggLyB3aW5kb3cuaW5uZXJIZWlnaHQsIDAuMiwgMjIwKTtcblxuICAgIC8vIEJhbGFuY2VkIGdvbGRlbi10d2lsaWdodCBsaWdodGluZyBmb3IgY3Jpc3AgbG93LXBvbHkgc2lsaG91ZXR0ZXNcbiAgICBjb25zdCBoZW1pID0gbmV3IFRIUkVFLkhlbWlzcGhlcmVMaWdodCgweGZmZTFiZSwgMHgzMDNiNTksIDEuNTUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGhlbWkpO1xuXG4gICAgY29uc3Qgc3VuID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoMHhmZmQwOWMsIDIuOSk7XG4gICAgc3VuLnBvc2l0aW9uLnNldCgyMiwgMzQsIDE4KTtcbiAgICBzdW4uY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgc3VuLnNoYWRvdy5tYXBTaXplLnNldCgyMDQ4LCAyMDQ4KTtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5uZWFyID0gMjtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5mYXIgPSA5NTtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5sZWZ0ID0gLTMwO1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLnJpZ2h0ID0gMzA7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEudG9wID0gMzA7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEuYm90dG9tID0gLTMwO1xuICAgIHN1bi5zaGFkb3cuYmlhcyA9IC0wLjAwMDU7XG4gICAgdGhpcy5zY2VuZS5hZGQoc3VuKTtcblxuICAgIGNvbnN0IHJpbSA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4N2NhN2U4LCAwLjg1KTtcbiAgICByaW0ucG9zaXRpb24uc2V0KC0yMCwgMTYsIC0yNCk7XG4gICAgdGhpcy5zY2VuZS5hZGQocmltKTtcblxuICAgIHRoaXMudmZ4ID0gbmV3IFZmeE1hbmFnZXIodGhpcy5zY2VuZSk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBBdWRpb01hbmFnZXIoKTtcblxuICAgIHRoaXMucGxheWVyID0gY3JlYXRlRmlnaHRlclN0YXRlKCdsb2NhbCcsIHRoaXMuZ2V0RGlzcGxheU5hbWUoKSwgdHJ1ZSwgeyB4OiAwLCB5OiAwLCB6OiAxMy41IH0sIE1hdGguUEkpO1xuICAgIHRoaXMucml2YWwgPSBjcmVhdGVGaWdodGVyU3RhdGUoJ3JpdmFsJywgJ1JpdmFsIChJQSknLCBmYWxzZSwgeyB4OiAwLCB5OiAwLCB6OiAtMTMuNSB9LCAwKTtcblxuICAgIHRoaXMudWkgPSBuZXcgR2FtZVVpKHtcbiAgICAgIG9uU3RhcnRBaTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnRBaU1hdGNoKCk7XG4gICAgICB9LFxuICAgICAgb25DcmVhdGVSb29tOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5jcmVhdGVQcml2YXRlUm9vbSgpO1xuICAgICAgfSxcbiAgICAgIG9uSm9pblJvb206IChjb2RlKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5qb2luUHJpdmF0ZVJvb20oY29kZSk7XG4gICAgICB9LFxuICAgICAgb25QbGF5ZXJOYW1lQ2hhbmdlOiAocmF3TmFtZSkgPT4ge1xuICAgICAgICB0aGlzLnNldFBsYXllck5hbWUocmF3TmFtZSk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVSZWFkeTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnJvb21TZXNzaW9uKSB7XG4gICAgICAgICAgdGhpcy5yb29tU2Vzc2lvbi50b2dnbGVSZWFkeSgpO1xuICAgICAgICAgIHRoaXMucmVmcmVzaExvYmJ5VWkoKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uU3RhcnRSb29tTWF0Y2g6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBpZiAodGhpcy5yb29tU2Vzc2lvbikge1xuICAgICAgICAgIHRoaXMucm9vbVNlc3Npb24uc3RhcnRNYXRjaCgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25SZXR1cm5Ub0xvYmJ5OiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnJvb21TZXNzaW9uKSB7XG4gICAgICAgICAgdGhpcy5yb29tU2Vzc2lvbi5yZXR1cm5Ub0xvYmJ5KCk7XG4gICAgICAgICAgdGhpcy5zZXRTY3JlZW4oJ2xvYmJ5Jyk7XG4gICAgICAgICAgdGhpcy5yZWZyZXNoTG9iYnlVaSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2V0U2NyZWVuKCd0aXRsZScpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25Mb2JieUJhY2s6ICgpID0+IHtcbiAgICAgICAgdGhpcy5sZWF2ZVJvb20oKTtcbiAgICAgICAgdGhpcy5zZXRTY3JlZW4oJ3RpdGxlJyk7XG4gICAgICB9LFxuICAgICAgb25Db3B5Q29kZTogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5yb29tU2Vzc2lvbikge1xuICAgICAgICAgIHRoaXMuY29weVRleHQodGhpcy5yb29tU2Vzc2lvbi5yb29tQ29kZSk7XG4gICAgICAgICAgdGhpcy51aS5zZXRDb3B5RmVlZGJhY2soKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgICBvbkV4aXRUb01lbnU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5sZWF2ZVJvb20oKTtcbiAgICAgICAgdGhpcy5leGl0UG9pbnRlckxvY2soKTtcbiAgICAgICAgdGhpcy5zZXRTY3JlZW4oJ3RpdGxlJyk7XG4gICAgICB9LFxuICAgICAgb25SZW1hdGNoOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnJvb21TZXNzaW9uPy5jb25uZWN0ZWQpIHtcbiAgICAgICAgICB0aGlzLnJvb21TZXNzaW9uLnNlbmQoeyB0eXBlOiAncmVtYXRjaCcgfSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZXNldFJvdW5kKCk7XG4gICAgICAgIHRoaXMuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgICB9LFxuICAgICAgb25TZWFsQ2xpY2s6IChpZCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnF1ZXVlU2VhbChpZCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSk7XG4gICAgdGhpcy51aS5zZXRQbGF5ZXJOYW1lSW5wdXRzKHRoaXMuZGVmYXVsdFBsYXllck5hbWUpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUkFQSUVSLmluaXQoKTtcbiAgICB0aGlzLnJhcGllcldvcmxkID0gbmV3IFJBUElFUi5Xb3JsZCh7IHg6IDAsIHk6IC1HUkFWSVRZLCB6OiAwIH0pO1xuXG4gICAgY29uc3QgW2FyZW5hRGF0YV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBidWlsZFJ1aW5zQXJlbmEodGhpcy5zY2VuZSwgUkFQSUVSLCB0aGlzLnJhcGllcldvcmxkKSxcbiAgICAgIHByZWxvYWRNb25rTW9kZWwoKSxcbiAgICAgIGxvYWRQcm9maWxlKCkudGhlbigocCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXRzLndpbnMgPSBwLndpbnM7XG4gICAgICAgIGlmIChwLnBsYXllck5hbWUpIHtcbiAgICAgICAgICB0aGlzLnBsYXllck5hbWUgPSBwLnBsYXllck5hbWU7XG4gICAgICAgICAgdGhpcy5wbGF5ZXIubmFtZSA9IHRoaXMuZ2V0RGlzcGxheU5hbWUoKTtcbiAgICAgICAgICB0aGlzLnVpLnNldFBsYXllck5hbWVJbnB1dHModGhpcy5wbGF5ZXJOYW1lKTtcbiAgICAgICAgfVxuICAgICAgfSksXG4gICAgXSk7XG4gICAgdGhpcy5hcmVuYSA9IGFyZW5hRGF0YTtcblxuICAgIHRoaXMucGxheWVyVmlzID0gY3JlYXRlRmlnaHRlclZpc3VhbCh0aGlzLnNjZW5lLCB0cnVlKTtcbiAgICB0aGlzLnJpdmFsVmlzID0gY3JlYXRlRmlnaHRlclZpc3VhbCh0aGlzLnNjZW5lLCBmYWxzZSk7XG4gICAgdXBkYXRlRmlnaHRlclZpc3VhbCh0aGlzLnBsYXllclZpcywgdGhpcy5wbGF5ZXIsIHRoaXMuY2FtZXJhLCAwKTtcbiAgICB1cGRhdGVGaWdodGVyVmlzdWFsKHRoaXMucml2YWxWaXMsIHRoaXMucml2YWwsIHRoaXMuY2FtZXJhLCAwKTtcblxuICAgIHRoaXMuc2V0U2NyZWVuKCd0aXRsZScpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgdGhpcy5hbmltYXRlKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICAvLyBBbGxvdyB0eXBpbmcgcm9vbSBjb2RlIGNsZWFubHlcbiAgICAgIGlmIChkb2N1bWVudC5hY3RpdmVFbGVtZW50ICYmIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQudGFnTmFtZSA9PT0gJ0lOUFVUJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5jb2RlID09PSAnVGFiJyB8fCBlLmNvZGUgPT09ICdLZXlIJykge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBvcGVuID0gdGhpcy51aS50b2dnbGVHdWlkZSgpO1xuICAgICAgICAgIGlmIChvcGVuKSB0aGlzLmV4aXRQb2ludGVyTG9jaygpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy51aS5pc0d1aWRlT3BlbigpKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmtleXMuYWRkKGUuY29kZSk7XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5wbGF5ZXIuZ3JvdW5kZWQgJiYgdGhpcy5wbGF5ZXIuYWxpdmUgJiYgdGhpcy5wbGF5ZXIuc3R1blRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnBsYXllci52ZWwueSA9IEpVTVBfU1BFRUQ7XG4gICAgICAgICAgdGhpcy5wbGF5ZXIuZ3JvdW5kZWQgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTaGlmdExlZnQnIHx8IGUuY29kZSA9PT0gJ1NoaWZ0UmlnaHQnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckRhc2godGhpcy5wbGF5ZXIpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUuc3RhcnRzV2l0aCgnRGlnaXQnKSkge1xuICAgICAgICBjb25zdCBuID0gTnVtYmVyKGUuY29kZS5yZXBsYWNlKCdEaWdpdCcsICcnKSk7XG4gICAgICAgIGlmIChuID49IDEgJiYgbiA8PSA2KSB7XG4gICAgICAgICAgdGhpcy5xdWV1ZVNlYWwobiBhcyBTZWFsSWQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUUnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLnRyeUNhc3RRdWV1ZWRTZWFsKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVEnIHx8IGUuY29kZSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgaWYgKHRoaXMucGxheWVyLnNlYWxRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgdGhpcy5wbGF5ZXIuc2VhbFF1ZXVlID0gW107XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjYW5jZWwnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjb250ZXh0bWVudScsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignbW91c2Vkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNHdWlkZU9wZW4oKSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKGUuYnV0dG9uID09PSAyKSB7XG4gICAgICAgIHRoaXMudHJ5Q2FzdFF1ZXVlZFNlYWwoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5idXR0b24gPT09IDApIHtcbiAgICAgICAgdGhpcy5tb3VzZURyYWdnaW5nID0gIXRoaXMucG9pbnRlckxvY2tlZDtcbiAgICAgICAgdGhpcy5sYXN0TW91c2VYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmxhc3RNb3VzZVkgPSBlLmNsaWVudFk7XG4gICAgICAgIGlmICghdGhpcy5wb2ludGVyTG9ja2VkICYmIHRoaXMuY2FudmFzLnJlcXVlc3RQb2ludGVyTG9jaykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBwID0gdGhpcy5jYW52YXMucmVxdWVzdFBvaW50ZXJMb2NrKCkgYXMgdW5rbm93biBhcyBQcm9taXNlPHZvaWQ+IHwgdW5kZWZpbmVkO1xuICAgICAgICAgICAgaWYgKHAgJiYgdHlwZW9mIHAuY2F0Y2ggPT09ICdmdW5jdGlvbicpIHAuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgLy8gUG9pbnRlciBsb2NrIG9wdGlvbmFsXG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignbW91c2V1cCcsICgpID0+IHtcbiAgICAgIHRoaXMubW91c2VEcmFnZ2luZyA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JsdXInLCAoKSA9PiB7XG4gICAgICB0aGlzLm1vdXNlRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMua2V5cy5jbGVhcigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndmlzaWJpbGl0eWNoYW5nZScsICgpID0+IHtcbiAgICAgIGlmIChkb2N1bWVudC5oaWRkZW4pIHtcbiAgICAgICAgdGhpcy5tb3VzZURyYWdnaW5nID0gZmFsc2U7XG4gICAgICAgIHRoaXMua2V5cy5jbGVhcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlbW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnVpLmlzR3VpZGVPcGVuKCkpIHJldHVybjtcbiAgICAgIGNvbnN0IGlzTG9ja2VkID0gdGhpcy5wb2ludGVyTG9ja2VkICYmIGRvY3VtZW50LnBvaW50ZXJMb2NrRWxlbWVudCA9PT0gdGhpcy5jYW52YXM7XG4gICAgICBpZiAoaXNMb2NrZWQpIHtcbiAgICAgICAgaWYgKHRoaXMucG9pbnRlckxvY2tTa2lwRXZlbnRzID4gMCB8fCBwZXJmb3JtYW5jZS5ub3coKSA8IHRoaXMucG9pbnRlckxvY2tJZ25vcmVVbnRpbCkge1xuICAgICAgICAgIGlmICh0aGlzLnBvaW50ZXJMb2NrU2tpcEV2ZW50cyA+IDApIHRoaXMucG9pbnRlckxvY2tTa2lwRXZlbnRzIC09IDE7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJhd1ggPSBlLm1vdmVtZW50WDtcbiAgICAgICAgY29uc3QgcmF3WSA9IGUubW92ZW1lbnRZO1xuICAgICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShyYXdYKSB8fCAhTnVtYmVyLmlzRmluaXRlKHJhd1kpKSByZXR1cm47XG4gICAgICAgIC8vIElnbm9yZSBicm93c2VyIHBvaW50ZXItbG9jayByZWNlbnRlci93YXJwIHNwaWtlc1xuICAgICAgICBpZiAoTWF0aC5hYnMocmF3WCkgPiAyNTAgfHwgTWF0aC5hYnMocmF3WSkgPiAyNTApIHJldHVybjtcbiAgICAgICAgY29uc3QgbXggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocmF3WCwgLTEyMCwgMTIwKTtcbiAgICAgICAgY29uc3QgbXkgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocmF3WSwgLTEyMCwgMTIwKTtcbiAgICAgICAgdGhpcy5jYW1ZYXcgLT0gbXggKiAwLjAwMjg7XG4gICAgICAgIHRoaXMuY2FtUGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5jYW1QaXRjaCArIG15ICogMC4wMDI0LCAtMC4yMiwgMC43Mik7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubW91c2VEcmFnZ2luZykge1xuICAgICAgICBpZiAoKGUuYnV0dG9ucyAmIDEpID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5tb3VzZURyYWdnaW5nID0gZmFsc2U7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGR4ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGUuY2xpZW50WCAtIHRoaXMubGFzdE1vdXNlWCwgLTEyMCwgMTIwKTtcbiAgICAgICAgY29uc3QgZHkgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoZS5jbGllbnRZIC0gdGhpcy5sYXN0TW91c2VZLCAtMTIwLCAxMjApO1xuICAgICAgICB0aGlzLmxhc3RNb3VzZVggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMubGFzdE1vdXNlWSA9IGUuY2xpZW50WTtcbiAgICAgICAgdGhpcy5jYW1ZYXcgLT0gZHggKiAwLjAwNDU7XG4gICAgICAgIHRoaXMuY2FtUGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5jYW1QaXRjaCArIGR5ICogMC4wMDM4LCAtMC4yMiwgMC43Mik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybG9ja2NoYW5nZScsICgpID0+IHtcbiAgICAgIGNvbnN0IG5vd0xvY2tlZCA9IGRvY3VtZW50LnBvaW50ZXJMb2NrRWxlbWVudCA9PT0gdGhpcy5jYW52YXM7XG4gICAgICBpZiAobm93TG9ja2VkICYmICF0aGlzLnBvaW50ZXJMb2NrZWQpIHtcbiAgICAgICAgdGhpcy5wb2ludGVyTG9ja0lnbm9yZVVudGlsID0gcGVyZm9ybWFuY2Uubm93KCkgKyA4MDtcbiAgICAgICAgdGhpcy5wb2ludGVyTG9ja1NraXBFdmVudHMgPSAyO1xuICAgICAgfVxuICAgICAgdGhpcy5wb2ludGVyTG9ja2VkID0gbm93TG9ja2VkO1xuICAgICAgdGhpcy5tb3VzZURyYWdnaW5nID0gZmFsc2U7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGV4aXRQb2ludGVyTG9jaygpOiB2b2lkIHtcbiAgICBpZiAoZG9jdW1lbnQucG9pbnRlckxvY2tFbGVtZW50ICYmIGRvY3VtZW50LmV4aXRQb2ludGVyTG9jaykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgZG9jdW1lbnQuZXhpdFBvaW50ZXJMb2NrKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucG9pbnRlckxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMubW91c2VEcmFnZ2luZyA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBjb3B5VGV4dCh0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAobmF2aWdhdG9yLmNsaXBib2FyZD8ud3JpdGVUZXh0KSB7XG4gICAgICBuYXZpZ2F0b3IuY2xpcGJvYXJkLndyaXRlVGV4dCh0ZXh0KS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRTY3JlZW4oczogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gcztcbiAgICB0aGlzLnVpLnNldFNjcmVlbihzKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXREaXNwbGF5TmFtZSgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGNsZWFuID0gc2FuaXRpemVQbGF5ZXJOYW1lKHRoaXMucGxheWVyTmFtZSk7XG4gICAgcmV0dXJuIGNsZWFuIHx8IHRoaXMuZGVmYXVsdFBsYXllck5hbWU7XG4gIH1cblxuICBwdWJsaWMgc2V0UGxheWVyTmFtZShyYXdOYW1lOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXllck5hbWUgPSBzYW5pdGl6ZVBsYXllck5hbWUocmF3TmFtZSk7XG4gICAgY29uc3QgZGlzcGxheSA9IHRoaXMuZ2V0RGlzcGxheU5hbWUoKTtcbiAgICB0aGlzLnBsYXllci5uYW1lID0gZGlzcGxheTtcbiAgICBpZiAodGhpcy5yb29tU2Vzc2lvbikge1xuICAgICAgdGhpcy5yb29tU2Vzc2lvbi5zZXRQbGF5ZXJOYW1lKGRpc3BsYXkpO1xuICAgICAgdGhpcy5yZWZyZXNoTG9iYnlVaSgpO1xuICAgIH1cbiAgICBzYXZlUHJvZmlsZSh7XG4gICAgICB3aW5zOiB0aGlzLnN0YXRzLndpbnMsXG4gICAgICBtYXRjaGVzOiB0aGlzLnN0YXRzLndpbnMgKyB0aGlzLnN0YXRzLnJpdmFsV2lucyxcbiAgICAgIHBsYXllck5hbWU6IHRoaXMucGxheWVyTmFtZSB8fCB1bmRlZmluZWQsXG4gICAgfSkuY2F0Y2goKCkgPT4ge30pO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGdldExvYmJ5U25hcHNob3QoKTogTG9iYnlTbmFwc2hvdCB8IG51bGwge1xuICAgIGlmICghdGhpcy5yb29tU2Vzc2lvbikgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHtcbiAgICAgIHJvb21Db2RlOiB0aGlzLnJvb21TZXNzaW9uLnJvb21Db2RlLFxuICAgICAgaXNIb3N0OiB0aGlzLnJvb21TZXNzaW9uLnJvbGUgPT09ICdob3N0JyxcbiAgICAgIGxvY2FsSWQ6IHRoaXMucm9vbVNlc3Npb24ucGVlcklkLFxuICAgICAgbWVtYmVyczogdGhpcy5yb29tU2Vzc2lvbi5nZXRNZW1iZXJzKCksXG4gICAgICBjYW5TdGFydDogdGhpcy5yb29tU2Vzc2lvbi5jYW5TdGFydE1hdGNoKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaExvYmJ5VWkoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZ2V0TG9iYnlTbmFwc2hvdCgpO1xuICAgIGlmIChzbmFwKSB7XG4gICAgICB0aGlzLnVpLnVwZGF0ZUxvYmJ5KHNuYXApO1xuICAgIH1cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0QWlNYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmxlYXZlUm9vbSgpO1xuICAgIHRoaXMubW9kZSA9ICdhaSc7XG4gICAgdGhpcy5yaXZhbC5uYW1lID0gJ1JpdmFsIChJQSknO1xuICAgIHRoaXMucmVzZXRSb3VuZCgpO1xuICAgIHRoaXMuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy51aS5zaG93Q2FsbG91dCgnXHUwMEExRFVFTE8gSU5JQ0lBRE8gXHUyMDE0IFRFSkUgVFVTIFNFTExPUyEnLCAnI2Y4ZDQ4MycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZVByaXZhdGVSb29tKCk6IHN0cmluZyB7XG4gICAgdGhpcy5sZWF2ZVJvb20oKTtcbiAgICBjb25zdCBjb2RlID0gZ2VuZXJhdGVSb29tQ29kZSg1KTtcbiAgICB0aGlzLm1vZGUgPSAncHZwX2hvc3QnO1xuICAgIHRoaXMuc2V0dXBSb29tU2Vzc2lvbihjb2RlLCAnaG9zdCcpO1xuICAgIHRoaXMuc2V0U2NyZWVuKCdsb2JieScpO1xuICAgIHRoaXMucmVmcmVzaExvYmJ5VWkoKTtcbiAgICByZXR1cm4gY29kZTtcbiAgfVxuXG4gIHB1YmxpYyBqb2luUHJpdmF0ZVJvb20oY29kZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5sZWF2ZVJvb20oKTtcbiAgICBjb25zdCBjbGVhbiA9IGNvZGUudHJpbSgpLnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy5tb2RlID0gJ3B2cF9ndWVzdCc7XG4gICAgdGhpcy5zZXR1cFJvb21TZXNzaW9uKGNsZWFuLCAnZ3Vlc3QnKTtcbiAgICB0aGlzLnNldFNjcmVlbignbG9iYnknKTtcbiAgICB0aGlzLnJlZnJlc2hMb2JieVVpKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwUm9vbVNlc3Npb24oY29kZTogc3RyaW5nLCByb2xlOiAnaG9zdCcgfCAnZ3Vlc3QnKTogdm9pZCB7XG4gICAgdGhpcy5yb29tU2Vzc2lvbiA9IG5ldyBQcml2YXRlUm9vbVNlc3Npb24oY29kZSwgcm9sZSwgdGhpcy5nZXREaXNwbGF5TmFtZSgpLCB7XG4gICAgICBvbk1lbWJlcnNDaGFuZ2VkOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2xvYmJ5Jykge1xuICAgICAgICAgIHRoaXMucmVmcmVzaExvYmJ5VWkoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25NYXRjaFN0YXJ0OiAobWVtYmVyczogUm9vbU1lbWJlcltdKSA9PiB7XG4gICAgICAgIGNvbnN0IGxvY2FsSWQgPSB0aGlzLnJvb21TZXNzaW9uPy5wZWVySWQ7XG4gICAgICAgIGNvbnN0IHJpdmFsTWVtYmVyID0gbWVtYmVycy5maW5kKChtKSA9PiBtLmlkICE9PSBsb2NhbElkKTtcbiAgICAgICAgdGhpcy5yaXZhbC5uYW1lID1cbiAgICAgICAgICByaXZhbE1lbWJlcj8ubmFtZSB8fCAocm9sZSA9PT0gJ2hvc3QnID8gJ1JpdmFsIChJbnZpdGFkbyknIDogJ1JpdmFsIChBbmZpdHJpXHUwMEYzbiknKTtcbiAgICAgICAgdGhpcy5yZXNldFJvdW5kKCk7XG4gICAgICAgIHRoaXMuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgICAgIHRoaXMudWkuc2hvd0NhbGxvdXQoYFx1MDBBMURVRUxPIFBWUCBJTklDSUFETyBcdTIwMTQgU0FMQSAke2NvZGV9IWAsICcjMzRkMzk5Jyk7XG4gICAgICB9LFxuICAgICAgb25SZXR1cm5Ub0xvYmJ5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuZXhpdFBvaW50ZXJMb2NrKCk7XG4gICAgICAgIHRoaXMuc2V0U2NyZWVuKCdsb2JieScpO1xuICAgICAgICB0aGlzLnJlZnJlc2hMb2JieVVpKCk7XG4gICAgICB9LFxuICAgICAgb25QZWVyRGlzY29ubmVjdGVkOiAoX21lbWJlcklkLCByZW1haW5pbmcpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnbG9iYnknKSB7XG4gICAgICAgICAgdGhpcy5yZWZyZXNoTG9iYnlVaSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgcmVtYWluaW5nLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgICB0aGlzLnVpLnNob3dDYWxsb3V0KCdSaXZhbCBkZXNjb25lY3RhZG8gXHUyMDE0IElBIHRvbWEgZWwgY29udHJvbCcsICcjZmJiZjI0Jyk7XG4gICAgICAgICAgdGhpcy5tb2RlID0gJ2FpJztcbiAgICAgICAgICB0aGlzLnJpdmFsLm5hbWUgPSAnUml2YWwgKElBKSc7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvblJlbW90ZVN0YXRlOiAoZGF0YSkgPT4ge1xuICAgICAgICB0aGlzLnJpdmFsLnBvcy54ICs9IChkYXRhLnBvcy54IC0gdGhpcy5yaXZhbC5wb3MueCkgKiAwLjQ1O1xuICAgICAgICB0aGlzLnJpdmFsLnBvcy55ICs9IChkYXRhLnBvcy55IC0gdGhpcy5yaXZhbC5wb3MueSkgKiAwLjQ1O1xuICAgICAgICB0aGlzLnJpdmFsLnBvcy56ICs9IChkYXRhLnBvcy56IC0gdGhpcy5yaXZhbC5wb3MueikgKiAwLjQ1O1xuICAgICAgICB0aGlzLnJpdmFsLnZlbCA9IHsgLi4uZGF0YS52ZWwgfTtcbiAgICAgICAgdGhpcy5yaXZhbC55YXcgPSBkYXRhLnlhdztcbiAgICAgICAgdGhpcy5yaXZhbC5ocCA9IGRhdGEuaHA7XG4gICAgICAgIHRoaXMucml2YWwuc3Bpcml0ID0gZGF0YS5zcGlyaXQ7XG4gICAgICAgIHRoaXMucml2YWwuc2VhbFF1ZXVlID0gWy4uLmRhdGEuc2VhbHNdO1xuICAgICAgICB0aGlzLnJpdmFsLnNoaWVsZFRpbWVyID0gZGF0YS5zaGllbGRUaW1lcjtcbiAgICAgICAgdGhpcy5yaXZhbC5zbG93VGltZXIgPSBkYXRhLnNsb3dUaW1lcjtcbiAgICAgICAgdGhpcy5yaXZhbC5kYXNoVGltZXIgPSBkYXRhLmRhc2hUaW1lcjtcbiAgICAgIH0sXG4gICAgICBvblJlbW90ZUNhc3Q6IChkYXRhKSA9PiB7XG4gICAgICAgIGNvbnN0IHRlY2ggPSBURUNITklRVUVTLmZpbmQoKHQpID0+IHQuaWQgPT09IGRhdGEudGVjaG5pcXVlSWQpO1xuICAgICAgICBpZiAodGVjaCkge1xuICAgICAgICAgIHRoaXMuZXhlY3V0ZVRlY2huaXF1ZSh0aGlzLnJpdmFsLCB0ZWNoLCBkYXRhLm9yaWdpbiwgZGF0YS5kaXIsIGRhdGEudGFyZ2V0UG9zLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvblJlbW90ZURhbWFnZTogKGRhdGEpID0+IHtcbiAgICAgICAgdGhpcy5hcHBseURhbWFnZSh0aGlzLnBsYXllciwgZGF0YS5hbW91bnQsIGRhdGEua25vY2tiYWNrLCBkYXRhLnNsb3cgPz8gMCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIG9uUmVtb3RlUmVtYXRjaDogKCkgPT4ge1xuICAgICAgICB0aGlzLnJlc2V0Um91bmQoKTtcbiAgICAgICAgdGhpcy5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxlYXZlUm9vbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yb29tU2Vzc2lvbikge1xuICAgICAgdGhpcy5yb29tU2Vzc2lvbi5kaXNwb3NlKCk7XG4gICAgICB0aGlzLnJvb21TZXNzaW9uID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc2V0Um91bmQoKTogdm9pZCB7XG4gICAgdGhpcy52ZnguY2xlYXJBbGwoKTtcbiAgICB0aGlzLmFpLnJlc2V0KCk7XG4gICAgdGhpcy5yb3VuZFRpbWUgPSBST1VORF9EVVJBVElPTjtcblxuICAgIGNvbnN0IGlzR3Vlc3QgPSB0aGlzLm1vZGUgPT09ICdwdnBfZ3Vlc3QnO1xuICAgIGNvbnN0IGxvY2FsU3Bhd246IFZlYzMgPSBpc0d1ZXN0ID8geyB4OiAwLCB5OiAwLCB6OiAtMTMuNSB9IDogeyB4OiAwLCB5OiAwLCB6OiAxMy41IH07XG4gICAgY29uc3Qgcml2YWxTcGF3bjogVmVjMyA9IGlzR3Vlc3QgPyB7IHg6IDAsIHk6IDAsIHo6IDEzLjUgfSA6IHsgeDogMCwgeTogMCwgejogLTEzLjUgfTtcbiAgICBjb25zdCBsb2NhbFlhdyA9IGlzR3Vlc3QgPyAwIDogTWF0aC5QSTtcbiAgICBjb25zdCByaXZhbFlhdyA9IGlzR3Vlc3QgPyBNYXRoLlBJIDogMDtcblxuICAgIHRoaXMucGxheWVyID0gY3JlYXRlRmlnaHRlclN0YXRlKCdsb2NhbCcsIHRoaXMuZ2V0RGlzcGxheU5hbWUoKSwgdHJ1ZSwgbG9jYWxTcGF3biwgbG9jYWxZYXcpO1xuICAgIHRoaXMucml2YWwgPSBjcmVhdGVGaWdodGVyU3RhdGUoJ3JpdmFsJywgdGhpcy5yaXZhbC5uYW1lLCBmYWxzZSwgcml2YWxTcGF3biwgcml2YWxZYXcpO1xuXG4gICAgdGhpcy5jYW1ZYXcgPSBsb2NhbFlhdztcbiAgICB0aGlzLmNhbVBpdGNoID0gMC4yMjtcbiAgICB0aGlzLmNhbVBvc1Ntb290aC5zZXQobG9jYWxTcGF3bi54LCA0LjIsIGxvY2FsU3Bhd24ueiArIChpc0d1ZXN0ID8gLTYuNSA6IDYuNSkpO1xuICAgIHRoaXMuY2FtTG9va1Ntb290aC5zZXQoMCwgMS41LCAwKTtcbiAgICB0aGlzLm1vdXNlRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmdhbWVwYWRTdGlja0FybWVkLmNsZWFyKCk7XG4gICAgdGhpcy5rZXlzLmNsZWFyKCk7XG4gIH1cblxuICBwcml2YXRlIHF1ZXVlU2VhbChpZDogU2VhbElkKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnBsYXllci5hbGl2ZSB8fCB0aGlzLnBsYXllci5zdHVuVGltZXIgPiAwKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGxheWVyLnNlYWxRdWV1ZS5sZW5ndGggPj0gNCkge1xuICAgICAgdGhpcy5wbGF5ZXIuc2VhbFF1ZXVlID0gW107XG4gICAgfVxuICAgIHRoaXMucGxheWVyLnNlYWxRdWV1ZS5wdXNoKGlkKTtcbiAgICB0aGlzLnN0YXRzLnNlYWxzV292ZW4gKz0gMTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWFsKGlkKTtcbiAgICB0cmlnZ2VyU2VhbFBvc2VWaXN1YWwodGhpcy5wbGF5ZXJWaXMsIFNFQUxTW2lkXS5jb2xvcik7XG4gICAgdGhpcy52Znguc3Bhd25CdXJzdChcbiAgICAgIHsgeDogdGhpcy5wbGF5ZXIucG9zLngsIHk6IHRoaXMucGxheWVyLnBvcy55ICsgMS4yNSwgejogdGhpcy5wbGF5ZXIucG9zLnogfSxcbiAgICAgIFNFQUxTW2lkXS5jb2xvcixcbiAgICAgIDUsXG4gICAgICAzLjUsXG4gICAgICAwLjcsXG4gICAgICAxLjVcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlDYXN0UXVldWVkU2VhbCgpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMucGxheWVyLmFsaXZlIHx8IHRoaXMucGxheWVyLnN0dW5UaW1lciA+IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0ZWNoID0gZmluZEV4YWN0VGVjaG5pcXVlKHRoaXMucGxheWVyLnNlYWxRdWV1ZSk7XG4gICAgaWYgKCF0ZWNoKSB7XG4gICAgICBpZiAodGhpcy5wbGF5ZXIuc2VhbFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjYW5jZWwnKTtcbiAgICAgICAgdGhpcy51aS5zaG93Q2FsbG91dCgnU2VjdWVuY2lhIGludlx1MDBFMWxpZGEgXHUyMDE0IENvbnN1bHRhIGxhIEd1XHUwMEVEYSBbSF0nLCAnI2ZjYTVhNScpO1xuICAgICAgICB0aGlzLnBsYXllci5zZWFsUXVldWUgPSBbXTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuY2FzdExvY2FsVGVjaG5pcXVlKHRlY2gpO1xuICB9XG5cbiAgcHVibGljIGNhc3RMb2NhbFRlY2huaXF1ZSh0ZWNoOiBUZWNobmlxdWVEZWYpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5wbGF5ZXIuc3Bpcml0IDwgdGVjaC5zcGlyaXRDb3N0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NhbmNlbCcpO1xuICAgICAgdGhpcy51aS5zaG93Q2FsbG91dCgnRXNwXHUwMEVEcml0dSBpbnN1ZmljaWVudGUnLCAnIzdkZDNmYycpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMucGxheWVyLnNwaXJpdCAtPSB0ZWNoLnNwaXJpdENvc3Q7XG4gICAgdGhpcy5wbGF5ZXIuc2VhbFF1ZXVlID0gW107XG4gICAgdGhpcy5zdGF0cy50ZWNobmlxdWVzQ2FzdCArPSAxO1xuXG4gICAgLy8gQWltIGRpcmVjdGlvbiBmcm9tIGNhbWVyYSBmb3J3YXJkICh3aXRoIG1pbGQgdmVydGljYWwgYXNzaXN0IHRvd2FyZCByaXZhbCB3aGVuIGNsb3NlIHRvIGNyb3NzaGFpcilcbiAgICBjb25zdCBkaXIgPSBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgIE1hdGguc2luKHRoaXMuY2FtWWF3KSAqIE1hdGguY29zKHRoaXMuY2FtUGl0Y2ggKiAwLjY1KSxcbiAgICAgIC1NYXRoLnNpbih0aGlzLmNhbVBpdGNoICogMC41NSkgKyAwLjA0LFxuICAgICAgTWF0aC5jb3ModGhpcy5jYW1ZYXcpICogTWF0aC5jb3ModGhpcy5jYW1QaXRjaCAqIDAuNjUpXG4gICAgKS5ub3JtYWxpemUoKTtcblxuICAgIHRoaXMucGxheWVyLnlhdyA9IE1hdGguYXRhbjIoZGlyLngsIGRpci56KTtcblxuICAgIGNvbnN0IG9yaWdpbjogVmVjMyA9IHtcbiAgICAgIHg6IHRoaXMucGxheWVyLnBvcy54ICsgZGlyLnggKiAxLjEsXG4gICAgICB5OiB0aGlzLnBsYXllci5wb3MueSArIDEuMzIsXG4gICAgICB6OiB0aGlzLnBsYXllci5wb3MueiArIGRpci56ICogMS4xLFxuICAgIH07XG5cbiAgICBjb25zdCB0YXJnZXRQb3M6IFZlYzMgPSB7XG4gICAgICB4OiB0aGlzLnJpdmFsLnBvcy54LFxuICAgICAgeTogdGhpcy5yaXZhbC5wb3MueSxcbiAgICAgIHo6IHRoaXMucml2YWwucG9zLnosXG4gICAgfTtcblxuICAgIHRoaXMuZXhlY3V0ZVRlY2huaXF1ZSh0aGlzLnBsYXllciwgdGVjaCwgb3JpZ2luLCB7IHg6IGRpci54LCB5OiBkaXIueSwgejogZGlyLnogfSwgdGFyZ2V0UG9zLCB0cnVlKTtcblxuICAgIGlmICh0aGlzLnJvb21TZXNzaW9uPy5jb25uZWN0ZWQpIHtcbiAgICAgIHRoaXMucm9vbVNlc3Npb24uc2VuZCh7XG4gICAgICAgIHR5cGU6ICdjYXN0JyxcbiAgICAgICAgcGF5bG9hZDoge1xuICAgICAgICAgIHRlY2huaXF1ZUlkOiB0ZWNoLmlkLFxuICAgICAgICAgIG9yaWdpbixcbiAgICAgICAgICBkaXI6IHsgeDogZGlyLngsIHk6IGRpci55LCB6OiBkaXIueiB9LFxuICAgICAgICAgIHRhcmdldFBvcyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgZXhlY3V0ZVRlY2huaXF1ZShcbiAgICBjYXN0ZXI6IEZpZ2h0ZXJTdGF0ZSxcbiAgICB0ZWNoOiBUZWNobmlxdWVEZWYsXG4gICAgb3JpZ2luOiBWZWMzLFxuICAgIGRpcjogVmVjMyxcbiAgICB0YXJnZXRQb3M6IFZlYzMsXG4gICAgaXNMb2NhbENhc3RlcjogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjYXN0ZXIuY2FzdEFuaW1UaW1lciA9IDAuNDI7XG4gICAgY2FzdGVyLmNhc3RFbGVtZW50ID0gdGVjaC5lbGVtZW50O1xuICAgIHRoaXMuYXVkaW8ucGxheUNhc3QodGVjaC5lbGVtZW50LCB0ZWNoLnRpZXIgPT09ICdkZWZpbml0aXZhJyk7XG4gICAgaWYgKGlzTG9jYWxDYXN0ZXIgfHwgdGVjaC50aWVyID09PSAnZGVmaW5pdGl2YScpIHtcbiAgICAgIHRoaXMudWkuc2hvd0NhbGxvdXQoXG4gICAgICAgIGAke3RlY2gudGllciA9PT0gJ2RlZmluaXRpdmEnID8gJ1x1MjYwNSAnIDogJyd9JHt0ZWNoLm5hbWUudG9VcHBlckNhc2UoKX1gLFxuICAgICAgICBFTEVNRU5UX0NPTE9SU1t0ZWNoLmVsZW1lbnRdXG4gICAgICApO1xuICAgIH1cbiAgICBpZiAodGVjaC50aWVyID09PSAnZGVmaW5pdGl2YScpIHtcbiAgICAgIHRoaXMuYWRkQ2FtZXJhU2hha2UoMC4zNSwgMC4zNSk7XG4gICAgfVxuXG4gICAgY29uc3Qgb3Bwb25lbnQgPSBjYXN0ZXIuaXNMb2NhbCA/IHRoaXMucml2YWwgOiB0aGlzLnBsYXllcjtcblxuICAgIHN3aXRjaCAodGVjaC5pZCkge1xuICAgICAgY2FzZSAnYm9sYV9pZ25lYSc6XG4gICAgICAgIHRoaXMudmZ4LnNwYXduUHJvamVjdGlsZShjYXN0ZXIuaWQsIHRlY2guaWQsICdmdWVnbycsIG9yaWdpbiwgZGlyLCAyNiwgMC41MiwgdGVjaC5kYW1hZ2UsIDksIGZhbHNlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvbmRhX2NvcnRhbnRlJzpcbiAgICAgICAgdGhpcy52Znguc3Bhd25Qcm9qZWN0aWxlKGNhc3Rlci5pZCwgdGVjaC5pZCwgJ2FndWEnLCBvcmlnaW4sIGRpciwgMjEsIDAuOTUsIHRlY2guZGFtYWdlLCAxNSwgZmFsc2UpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ211cm9fcGV0cmVvJzoge1xuICAgICAgICBjb25zdCB3YWxsUG9zOiBWZWMzID0ge1xuICAgICAgICAgIHg6IGNhc3Rlci5wb3MueCArIE1hdGguc2luKGNhc3Rlci55YXcpICogMi41LFxuICAgICAgICAgIHk6IDAsXG4gICAgICAgICAgejogY2FzdGVyLnBvcy56ICsgTWF0aC5jb3MoY2FzdGVyLnlhdykgKiAyLjUsXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMudmZ4LnNwYXduU3RvbmVXYWxsKGNhc3Rlci5pZCwgd2FsbFBvcywgY2FzdGVyLnlhdywgdGhpcy5hcmVuYS5zdG9uZU1hdGVyaWFsKTtcbiAgICAgICAgY2FzdGVyLnNoaWVsZFRpbWVyID0gMi40O1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3JhZmFnYV92ZWxveic6IHtcbiAgICAgICAgLy8gRXZhc2l2ZSBhaXIgZGFzaCArIHJhZGlhbCBwdXNoYmFjayBzaG9ja3dhdmVcbiAgICAgICAgY2FzdGVyLmRhc2hUaW1lciA9IDAuMjg7XG4gICAgICAgIGNhc3Rlci5kYXNoRGlyID0geyB4OiBkaXIueCwgeTogMCwgejogZGlyLnogfTtcbiAgICAgICAgdGhpcy52Znguc3Bhd25BcmVhRWZmZWN0KGNhc3Rlci5pZCwgdGVjaC5pZCwgJ2FpcmUnLCBjYXN0ZXIucG9zLCA0LjYsIHRlY2guZGFtYWdlLCAwLjU1KTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3Qob3Bwb25lbnQucG9zLnggLSBjYXN0ZXIucG9zLngsIG9wcG9uZW50LnBvcy56IC0gY2FzdGVyLnBvcy56KTtcbiAgICAgICAgaWYgKGRpc3QgPD0gNC44ICYmIGlzTG9jYWxDYXN0ZXIpIHtcbiAgICAgICAgICBjb25zdCBueCA9IChvcHBvbmVudC5wb3MueCAtIGNhc3Rlci5wb3MueCkgLyAoZGlzdCB8fCAxKTtcbiAgICAgICAgICBjb25zdCBueiA9IChvcHBvbmVudC5wb3MueiAtIGNhc3Rlci5wb3MueikgLyAoZGlzdCB8fCAxKTtcbiAgICAgICAgICB0aGlzLmluZmxpY3REYW1hZ2VPblRhcmdldChvcHBvbmVudCwgdGVjaC5kYW1hZ2UsIHsgeDogbnggKiAxNiwgeTogNSwgejogbnogKiAxNiB9LCAwKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3Rvcm1lbnRhX2Z1ZWdvJzoge1xuICAgICAgICAvLyBQbGFjZSBmaWVyeSBzdG9ybSBwaWxsYXIgYXQgYWltZWQgcG9pbnQgLyByaXZhbCB2aWNpbml0eVxuICAgICAgICBjb25zdCBkaXN0VG9SaXZhbCA9IE1hdGguaHlwb3QodGFyZ2V0UG9zLnggLSBjYXN0ZXIucG9zLngsIHRhcmdldFBvcy56IC0gY2FzdGVyLnBvcy56KTtcbiAgICAgICAgY29uc3QgY2FzdERpc3QgPSBNYXRoLm1pbigxOCwgTWF0aC5tYXgoNSwgZGlzdFRvUml2YWwpKTtcbiAgICAgICAgY29uc3Qgc3Rvcm1Qb3M6IFZlYzMgPVxuICAgICAgICAgIGRpc3RUb1JpdmFsIDwgMjBcbiAgICAgICAgICAgID8geyB4OiB0YXJnZXRQb3MueCwgeTogMCwgejogdGFyZ2V0UG9zLnogfVxuICAgICAgICAgICAgOiB7IHg6IGNhc3Rlci5wb3MueCArIGRpci54ICogY2FzdERpc3QsIHk6IDAsIHo6IGNhc3Rlci5wb3MueiArIGRpci56ICogY2FzdERpc3QgfTtcbiAgICAgICAgdGhpcy52Znguc3Bhd25BcmVhRWZmZWN0KGNhc3Rlci5pZCwgdGVjaC5pZCwgJ2Z1ZWdvJywgc3Rvcm1Qb3MsIDQuNCwgdGVjaC5kYW1hZ2UsIDEuNSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAncHJpc2lvbl9hY3VhdGljYSc6IHtcbiAgICAgICAgY29uc3QgdHJhcFBvczogVmVjMyA9IHsgeDogdGFyZ2V0UG9zLngsIHk6IDAsIHo6IHRhcmdldFBvcy56IH07XG4gICAgICAgIHRoaXMudmZ4LnNwYXduQXJlYUVmZmVjdChjYXN0ZXIuaWQsIHRlY2guaWQsICdhZ3VhJywgdHJhcFBvcywgNC4wLCB0ZWNoLmRhbWFnZSwgMS42KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICd0ZXJyZW1vdG9fcnVpbmFzJzoge1xuICAgICAgICB0aGlzLnZmeC5zcGF3bkFyZWFFZmZlY3QoY2FzdGVyLmlkLCB0ZWNoLmlkLCAndGllcnJhJywgY2FzdGVyLnBvcywgNy4yLCB0ZWNoLmRhbWFnZSwgMS4zNSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAndGlmb25fY29ydGFudGUnOiB7XG4gICAgICAgIHRoaXMudmZ4LnNwYXduUHJvamVjdGlsZShjYXN0ZXIuaWQsIHRlY2guaWQsICdhaXJlJywgb3JpZ2luLCB7IHg6IGRpci54LCB5OiAwLCB6OiBkaXIueiB9LCAxOSwgMS40NSwgdGVjaC5kYW1hZ2UsIDIwLCB0cnVlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRGFzaChmOiBGaWdodGVyU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoIWYuYWxpdmUgfHwgZi5kYXNoQ29vbGRvd24gPiAwIHx8IGYuc3R1blRpbWVyID4gMCkgcmV0dXJuO1xuICAgIGNvbnN0IG1vdmVEaXIgPSB0aGlzLmdldExvY2FsTW92ZVZlY3RvcigpO1xuICAgIGxldCBkeCA9IG1vdmVEaXIueDtcbiAgICBsZXQgZHogPSBtb3ZlRGlyLno7XG4gICAgaWYgKE1hdGguaHlwb3QoZHgsIGR6KSA8IDAuMSkge1xuICAgICAgZHggPSBNYXRoLnNpbih0aGlzLmNhbVlhdyk7XG4gICAgICBkeiA9IE1hdGguY29zKHRoaXMuY2FtWWF3KTtcbiAgICB9XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHopIHx8IDE7XG4gICAgZi5kYXNoRGlyID0geyB4OiBkeCAvIGxlbiwgeTogMCwgejogZHogLyBsZW4gfTtcbiAgICBmLmRhc2hUaW1lciA9IERBU0hfRFVSQVRJT047XG4gICAgZi5kYXNoQ29vbGRvd24gPSBEQVNIX0NPT0xET1dOO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZGFzaCcpO1xuICAgIHRoaXMudmZ4LnNwYXduQnVyc3QoeyB4OiBmLnBvcy54LCB5OiBmLnBvcy55ICsgMC45LCB6OiBmLnBvcy56IH0sICcjYTVmM2ZjJywgMTAsIDUuNSwgMC45LCAyKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RhbmRhcmRHYW1lcGFkKCk6IEdhbWVwYWQgfCBudWxsIHtcbiAgICBpZiAoIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGFkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcGFkID0gcGFkc1tpXTtcbiAgICAgIGlmIChwYWQgJiYgcGFkLmNvbm5lY3RlZCAmJiBwYWQubWFwcGluZyA9PT0gJ3N0YW5kYXJkJykge1xuICAgICAgICByZXR1cm4gcGFkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0R2FtZXBhZEFybWVkU3RhdGUocGFkSW5kZXg6IG51bWJlcik6IHsgbGVmdDogYm9vbGVhbjsgcmlnaHQ6IGJvb2xlYW4gfSB7XG4gICAgbGV0IHN0YXRlID0gdGhpcy5nYW1lcGFkU3RpY2tBcm1lZC5nZXQocGFkSW5kZXgpO1xuICAgIGlmICghc3RhdGUpIHtcbiAgICAgIHN0YXRlID0geyBsZWZ0OiBmYWxzZSwgcmlnaHQ6IGZhbHNlIH07XG4gICAgICB0aGlzLmdhbWVwYWRTdGlja0FybWVkLnNldChwYWRJbmRleCwgc3RhdGUpO1xuICAgIH1cbiAgICByZXR1cm4gc3RhdGU7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUdhbWVwYWRDYW1lcmEoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZCA9IHRoaXMuZ2V0U3RhbmRhcmRHYW1lcGFkKCk7XG4gICAgaWYgKCFwYWQgfHwgcGFkLmF4ZXMubGVuZ3RoIDwgNCkgcmV0dXJuO1xuICAgIGNvbnN0IHJhd1J4ID0gcGFkLmF4ZXNbMl0gPz8gMDtcbiAgICBjb25zdCByYXdSeSA9IHBhZC5heGVzWzNdID8/IDA7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUocmF3UngpIHx8ICFOdW1iZXIuaXNGaW5pdGUocmF3UnkpKSByZXR1cm47XG5cbiAgICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KHJhd1J4LCByYXdSeSk7XG4gICAgY29uc3QgYXJtZWQgPSB0aGlzLmdldEdhbWVwYWRBcm1lZFN0YXRlKHBhZC5pbmRleCk7XG4gICAgLy8gUmVxdWlyZSB0aGUgcmlnaHQgc3RpY2sgdG8gYmUgc2VlbiBjZW50ZXJlZCBhdCBsZWFzdCBvbmNlIHNvIHN0dWNrL25vbi1jZW50ZXJlZCBheGVzIG5ldmVyIHNwaW4gdGhlIGNhbWVyYVxuICAgIGlmICghYXJtZWQucmlnaHQpIHtcbiAgICAgIGlmIChtYWcgPCAwLjIpIGFybWVkLnJpZ2h0ID0gdHJ1ZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBkZWFkem9uZSA9IDAuMjU7XG4gICAgaWYgKG1hZyA8PSBkZWFkem9uZSkgcmV0dXJuO1xuICAgIGNvbnN0IHNjYWxlID0gKG1hZyAtIGRlYWR6b25lKSAvICgxIC0gZGVhZHpvbmUpO1xuICAgIGNvbnN0IHJ4ID0gKHJhd1J4IC8gbWFnKSAqIHNjYWxlO1xuICAgIGNvbnN0IHJ5ID0gKHJhd1J5IC8gbWFnKSAqIHNjYWxlO1xuICAgIHRoaXMuY2FtWWF3IC09IHJ4ICogMi4yICogZHQ7XG4gICAgdGhpcy5jYW1QaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLmNhbVBpdGNoICsgcnkgKiAxLjUgKiBkdCwgLTAuMjIsIDAuNzIpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRMb2NhbE1vdmVWZWN0b3IoKTogVmVjMyB7XG4gICAgbGV0IGZ3ZCA9IDA7XG4gICAgbGV0IHJpZ2h0ID0gMDtcbiAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5VycpIHx8IHRoaXMua2V5cy5oYXMoJ0Fycm93VXAnKSkgZndkICs9IDE7XG4gICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleVMnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0Rvd24nKSkgZndkIC09IDE7XG4gICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleUQnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd1JpZ2h0JykpIHJpZ2h0ICs9IDE7XG4gICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleUEnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0xlZnQnKSkgcmlnaHQgLT0gMTtcblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydCAoc3RhbmRhcmQgbWFwcGluZyArIG5ldXRyYWwgYXJtaW5nIHRvIHByZXZlbnQgcGhhbnRvbSBkcmlmdClcbiAgICBjb25zdCBwYWQgPSB0aGlzLmdldFN0YW5kYXJkR2FtZXBhZCgpO1xuICAgIGlmIChwYWQgJiYgcGFkLmF4ZXMubGVuZ3RoID49IDIpIHtcbiAgICAgIGNvbnN0IHJhd0x4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgIGNvbnN0IHJhd0x5ID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3THgpICYmIE51bWJlci5pc0Zpbml0ZShyYXdMeSkpIHtcbiAgICAgICAgY29uc3QgbWFnID0gTWF0aC5oeXBvdChyYXdMeCwgcmF3THkpO1xuICAgICAgICBjb25zdCBhcm1lZCA9IHRoaXMuZ2V0R2FtZXBhZEFybWVkU3RhdGUocGFkLmluZGV4KTtcbiAgICAgICAgaWYgKCFhcm1lZC5sZWZ0KSB7XG4gICAgICAgICAgaWYgKG1hZyA8IDAuMikgYXJtZWQubGVmdCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSBpZiAobWFnID4gMC4yNSkge1xuICAgICAgICAgIGNvbnN0IHNjYWxlID0gKG1hZyAtIDAuMjUpIC8gMC43NTtcbiAgICAgICAgICByaWdodCArPSAocmF3THggLyBtYWcpICogc2NhbGU7XG4gICAgICAgICAgZndkIC09IChyYXdMeSAvIG1hZykgKiBzY2FsZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHNpblkgPSBNYXRoLnNpbih0aGlzLmNhbVlhdyk7XG4gICAgY29uc3QgY29zWSA9IE1hdGguY29zKHRoaXMuY2FtWWF3KTtcbiAgICAvLyBGb3J3YXJkIGlzICgrc2luWSwgK2Nvc1kpLCBSaWdodCBpcyAoLWNvc1ksICtzaW5ZKVxuICAgIGNvbnN0IG14ID0gc2luWSAqIGZ3ZCAtIGNvc1kgKiByaWdodDtcbiAgICBjb25zdCBteiA9IGNvc1kgKiBmd2QgKyBzaW5ZICogcmlnaHQ7XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChteCwgbXopO1xuICAgIGlmIChsZW4gPiAxKSByZXR1cm4geyB4OiBteCAvIGxlbiwgeTogMCwgejogbXogLyBsZW4gfTtcbiAgICByZXR1cm4geyB4OiBteCwgeTogMCwgejogbXogfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWxsT2JzdGFjbGVzKCk6IE9ic3RhY2xlQm94W10ge1xuICAgIGNvbnN0IGxpc3Q6IE9ic3RhY2xlQm94W10gPSBbLi4udGhpcy5hcmVuYS5vYnN0YWNsZXNdO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLnZmeC5iYXJyaWVycykge1xuICAgICAgbGlzdC5wdXNoKGIub2JzdGFjbGUpO1xuICAgIH1cbiAgICByZXR1cm4gbGlzdDtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcEZpZ2h0ZXJQaHlzaWNzKGY6IEZpZ2h0ZXJTdGF0ZSwgbW92ZVg6IG51bWJlciwgbW92ZVo6IG51bWJlciwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFBhc3NpdmUgRXNwXHUwMEVEcml0dSByZWdlbmVyYXRpb25cbiAgICBmLnNwaXJpdCA9IE1hdGgubWluKGYubWF4U3Bpcml0LCBmLnNwaXJpdCArIFNQSVJJVF9SRUdFTl9QRVJfU0VDICogZHQpO1xuXG4gICAgLy8gQ29vbGRvd25zICYgdGltZXJzXG4gICAgaWYgKGYuZGFzaFRpbWVyID4gMCkgZi5kYXNoVGltZXIgPSBNYXRoLm1heCgwLCBmLmRhc2hUaW1lciAtIGR0KTtcbiAgICBpZiAoZi5kYXNoQ29vbGRvd24gPiAwKSBmLmRhc2hDb29sZG93biA9IE1hdGgubWF4KDAsIGYuZGFzaENvb2xkb3duIC0gZHQpO1xuICAgIGlmIChmLnNoaWVsZFRpbWVyID4gMCkgZi5zaGllbGRUaW1lciA9IE1hdGgubWF4KDAsIGYuc2hpZWxkVGltZXIgLSBkdCk7XG4gICAgaWYgKGYuc2xvd1RpbWVyID4gMCkgZi5zbG93VGltZXIgPSBNYXRoLm1heCgwLCBmLnNsb3dUaW1lciAtIGR0KTtcbiAgICBpZiAoZi5zdHVuVGltZXIgPiAwKSBmLnN0dW5UaW1lciA9IE1hdGgubWF4KDAsIGYuc3R1blRpbWVyIC0gZHQpO1xuICAgIGlmIChmLmNhc3RBbmltVGltZXIgPiAwKSBmLmNhc3RBbmltVGltZXIgPSBNYXRoLm1heCgwLCBmLmNhc3RBbmltVGltZXIgLSBkdCk7XG4gICAgaWYgKGYuaGl0Rmxhc2ggPiAwKSBmLmhpdEZsYXNoID0gTWF0aC5tYXgoMCwgZi5oaXRGbGFzaCAtIGR0KTtcblxuICAgIGNvbnN0IHNwZWVkTXVsdCA9IGYuc2xvd1RpbWVyID4gMCA/IDAuNDIgOiAxLjA7XG5cbiAgICBpZiAoZi5kYXNoVGltZXIgPiAwKSB7XG4gICAgICBmLnZlbC54ID0gZi5kYXNoRGlyLnggKiBEQVNIX1NQRUVEO1xuICAgICAgZi52ZWwueiA9IGYuZGFzaERpci56ICogREFTSF9TUEVFRDtcbiAgICB9IGVsc2UgaWYgKGYuc3R1blRpbWVyIDw9IDAgJiYgZi5hbGl2ZSkge1xuICAgICAgY29uc3QgdGFyZ2V0VnggPSBtb3ZlWCAqIE1PVkVfU1BFRUQgKiBzcGVlZE11bHQ7XG4gICAgICBjb25zdCB0YXJnZXRWeiA9IG1vdmVaICogTU9WRV9TUEVFRCAqIHNwZWVkTXVsdDtcbiAgICAgIGNvbnN0IGJsZW5kID0gZi5ncm91bmRlZCA/IE1hdGgubWluKDEsIGR0ICogMTQpIDogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgICAgZi52ZWwueCArPSAodGFyZ2V0VnggLSBmLnZlbC54KSAqIGJsZW5kO1xuICAgICAgZi52ZWwueiArPSAodGFyZ2V0VnogLSBmLnZlbC56KSAqIGJsZW5kO1xuXG4gICAgICBpZiAoZi5pc0xvY2FsICYmIE1hdGguaHlwb3QobW92ZVgsIG1vdmVaKSA+IDAuMTUgJiYgZi5jYXN0QW5pbVRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3QgZGVzaXJlZFlhdyA9IE1hdGguYXRhbjIobW92ZVgsIG1vdmVaKTtcbiAgICAgICAgbGV0IGRpZmYgPSBkZXNpcmVkWWF3IC0gZi55YXc7XG4gICAgICAgIHdoaWxlIChkaWZmID4gTWF0aC5QSSkgZGlmZiAtPSBNYXRoLlBJICogMjtcbiAgICAgICAgd2hpbGUgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgICAgZi55YXcgKz0gZGlmZiAqIE1hdGgubWluKDEsIGR0ICogMTIpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmLnZlbC54ICo9IE1hdGgubWF4KDAsIDEgLSBkdCAqIDYpO1xuICAgICAgZi52ZWwueiAqPSBNYXRoLm1heCgwLCAxIC0gZHQgKiA2KTtcbiAgICB9XG5cbiAgICAvLyBHcmF2aXR5XG4gICAgZi52ZWwueSAtPSBHUkFWSVRZICogZHQ7XG5cbiAgICAvLyBJbnRlZ3JhdGUgcG9zaXRpb25cbiAgICBmLnBvcy54ICs9IGYudmVsLnggKiBkdDtcbiAgICBmLnBvcy55ICs9IGYudmVsLnkgKiBkdDtcbiAgICBmLnBvcy56ICs9IGYudmVsLnogKiBkdDtcblxuICAgIGlmIChmLnBvcy55IDw9IDApIHtcbiAgICAgIGYucG9zLnkgPSAwO1xuICAgICAgZi52ZWwueSA9IDA7XG4gICAgICBmLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBSZXNvbHZlIGhvcml6b250YWwgY29sbGlzaW9uIGFnYWluc3QgcnVpbiB3YWxscywgcGlsbGFycywgYW5kIHRlbXBvcmFyeSBzdG9uZSBiYXJyaWVyc1xuICAgIGNvbnN0IG9ic3RhY2xlcyA9IHRoaXMuZ2V0QWxsT2JzdGFjbGVzKCk7XG4gICAgZm9yIChjb25zdCBvYiBvZiBvYnN0YWNsZXMpIHtcbiAgICAgIGlmIChmLnBvcy55ID4gb2IubWF4WSkgY29udGludWU7XG4gICAgICBjb25zdCBjbG9zZXN0WCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChmLnBvcy54LCBvYi5taW5YLCBvYi5tYXhYKTtcbiAgICAgIGNvbnN0IGNsb3Nlc3RaID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGYucG9zLnosIG9iLm1pblosIG9iLm1heFopO1xuICAgICAgY29uc3QgZHggPSBmLnBvcy54IC0gY2xvc2VzdFg7XG4gICAgICBjb25zdCBkeiA9IGYucG9zLnogLSBjbG9zZXN0WjtcbiAgICAgIGNvbnN0IGRpc3RTcSA9IGR4ICogZHggKyBkeiAqIGR6O1xuICAgICAgaWYgKGRpc3RTcSA8IFBMQVlFUl9SQURJVVMgKiBQTEFZRVJfUkFESVVTKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLnNxcnQoZGlzdFNxKSB8fCAwLjAwMDE7XG4gICAgICAgIGNvbnN0IHB1c2ggPSBQTEFZRVJfUkFESVVTIC0gZGlzdDtcbiAgICAgICAgZi5wb3MueCArPSAoZHggLyBkaXN0KSAqIHB1c2g7XG4gICAgICAgIGYucG9zLnogKz0gKGR6IC8gZGlzdCkgKiBwdXNoO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEtlZXAgaW5zaWRlIGNpcmN1bGFyIHN0b25lIGNvdXJ0eWFyZFxuICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KGYucG9zLngsIGYucG9zLnopO1xuICAgIGNvbnN0IG1heFIgPSB0aGlzLmFyZW5hLnJhZGl1cyAtIDEuMjtcbiAgICBpZiAociA+IG1heFIpIHtcbiAgICAgIGYucG9zLnggPSAoZi5wb3MueCAvIHIpICogbWF4UjtcbiAgICAgIGYucG9zLnogPSAoZi5wb3MueiAvIHIpICogbWF4UjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluZmxpY3REYW1hZ2VPblRhcmdldCh0YXJnZXQ6IEZpZ2h0ZXJTdGF0ZSwgcmF3RGFtYWdlOiBudW1iZXIsIGtub2NrYmFjazogVmVjMywgc2xvd0R1cmF0aW9uOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAnYWknICYmICF0YXJnZXQuaXNMb2NhbCAmJiB0aGlzLnJvb21TZXNzaW9uPy5jb25uZWN0ZWQpIHtcbiAgICAgIHRoaXMucm9vbVNlc3Npb24uc2VuZCh7XG4gICAgICAgIHR5cGU6ICdoaXQnLFxuICAgICAgICBwYXlsb2FkOiB7IGFtb3VudDogcmF3RGFtYWdlLCBrbm9ja2JhY2ssIHNsb3c6IHNsb3dEdXJhdGlvbiB9LFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMuYXBwbHlEYW1hZ2UodGFyZ2V0LCByYXdEYW1hZ2UsIGtub2NrYmFjaywgc2xvd0R1cmF0aW9uLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlEYW1hZ2UoXG4gICAgdGFyZ2V0OiBGaWdodGVyU3RhdGUsXG4gICAgcmF3RGFtYWdlOiBudW1iZXIsXG4gICAga25vY2tiYWNrOiBWZWMzLFxuICAgIHNsb3dEdXJhdGlvbjogbnVtYmVyLFxuICAgIHRyYWNrTG9jYWxTdGF0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGlmICghdGFyZ2V0LmFsaXZlKSByZXR1cm47XG4gICAgLy8gRGFzaCBncmFudHMgYnJpZWYgZXZhc2lvbiBpLWZyYW1lcyBhZ2FpbnN0IGJhc2ljIGhpdHNcbiAgICBpZiAodGFyZ2V0LmRhc2hUaW1lciA+IDAuMDggJiYgcmF3RGFtYWdlIDwgMzApIHtcbiAgICAgIHRoaXMudmZ4LnNwYXduQnVyc3QoeyB4OiB0YXJnZXQucG9zLngsIHk6IHRhcmdldC5wb3MueSArIDEuMSwgejogdGFyZ2V0LnBvcy56IH0sICcjYTVmM2ZjJywgOCwgNSwgMC44LCAyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBsZXQgZG1nID0gcmF3RGFtYWdlO1xuICAgIGlmICh0YXJnZXQuc2hpZWxkVGltZXIgPiAwKSB7XG4gICAgICBkbWcgPSBNYXRoLnJvdW5kKHJhd0RhbWFnZSAqIDAuMzUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzaGllbGQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdoaXQnKTtcbiAgICB9XG5cbiAgICB0YXJnZXQuaHAgPSBNYXRoLm1heCgwLCB0YXJnZXQuaHAgLSBkbWcpO1xuICAgIHRhcmdldC5oaXRGbGFzaCA9IDAuMjI7XG4gICAgdGFyZ2V0LnZlbC54ICs9IGtub2NrYmFjay54O1xuICAgIHRhcmdldC52ZWwueSArPSBNYXRoLm1heChrbm9ja2JhY2sueSwgMi41KTtcbiAgICB0YXJnZXQudmVsLnogKz0ga25vY2tiYWNrLno7XG4gICAgaWYgKHNsb3dEdXJhdGlvbiA+IDApIHtcbiAgICAgIHRhcmdldC5zbG93VGltZXIgPSBNYXRoLm1heCh0YXJnZXQuc2xvd1RpbWVyLCBzbG93RHVyYXRpb24pO1xuICAgIH1cblxuICAgIGlmICh0cmFja0xvY2FsU3RhdCAmJiAhdGFyZ2V0LmlzTG9jYWwpIHtcbiAgICAgIHRoaXMuc3RhdHMuZGFtYWdlRGVhbHQgKz0gZG1nO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0LmlzTG9jYWwpIHtcbiAgICAgIHRoaXMuYWRkQ2FtZXJhU2hha2UoMC4yNCwgMC4yMik7XG4gICAgfVxuXG4gICAgdGhpcy52Znguc3Bhd25CdXJzdCh7IHg6IHRhcmdldC5wb3MueCwgeTogdGFyZ2V0LnBvcy55ICsgMS4yLCB6OiB0YXJnZXQucG9zLnogfSwgJyNmYjkyM2MnLCAxMiwgNi41LCAxLjAsIDgpO1xuXG4gICAgaWYgKHRhcmdldC5ocCA8PSAwKSB7XG4gICAgICB0YXJnZXQuYWxpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZmluaXNoTWF0Y2goIXRhcmdldC5pc0xvY2FsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaE1hdGNoKHBsYXllcldvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgcmV0dXJuO1xuICAgIGlmIChwbGF5ZXJXb24pIHtcbiAgICAgIHRoaXMuc3RhdHMud2lucyArPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd2aWN0b3J5Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHMucml2YWxXaW5zICs9IDE7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2RlZmVhdCcpO1xuICAgIH1cbiAgICBzYXZlUHJvZmlsZSh7XG4gICAgICB3aW5zOiB0aGlzLnN0YXRzLndpbnMsXG4gICAgICBtYXRjaGVzOiB0aGlzLnN0YXRzLndpbnMgKyB0aGlzLnN0YXRzLnJpdmFsV2lucyxcbiAgICAgIHBsYXllck5hbWU6IHRoaXMucGxheWVyTmFtZSB8fCB1bmRlZmluZWQsXG4gICAgfSkuY2F0Y2goKCkgPT4ge30pO1xuICAgIHRoaXMuZXhpdFBvaW50ZXJMb2NrKCk7XG4gICAgdGhpcy51aS5zaG93R2FtZU92ZXIocGxheWVyV29uLCB0aGlzLnN0YXRzLCBCb29sZWFuKHRoaXMucm9vbVNlc3Npb24pKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkQ2FtZXJhU2hha2UoZHVyYXRpb246IG51bWJlciwgaW50ZW5zaXR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNoYWtlVGltZSA9IE1hdGgubWF4KHRoaXMuc2hha2VUaW1lLCBkdXJhdGlvbik7XG4gICAgdGhpcy5zaGFrZUludGVuc2l0eSA9IE1hdGgubWF4KHRoaXMuc2hha2VJbnRlbnNpdHksIGludGVuc2l0eSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBBbmltYXRlIHBlcmltZXRlciBicmF6aWVyIGZsYW1lc1xuICAgIGNvbnN0IG5vd1NlYyA9IHBlcmZvcm1hbmNlLm5vdygpICogMC4wMDQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmFyZW5hLmJyYXppZXJGbGFtZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGYgPSB0aGlzLmFyZW5hLmJyYXppZXJGbGFtZXNbaV07XG4gICAgICBjb25zdCBzID0gMC44NSArIE1hdGguc2luKG5vd1NlYyAqIDIuMSArIGkgKiAxLjQpICogMC4yMjtcbiAgICAgIGYuc2NhbGUuc2V0KHMsIHMgKiAxLjM1LCBzKTtcbiAgICAgIGYucm90YXRpb24ueSArPSBkdCAqIDIuNTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy50aXRsZU9yYml0QW5nbGUgKz0gZHQgKiAwLjE2O1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucm91bmRUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5yb3VuZFRpbWUgLSBkdCk7XG4gICAgaWYgKHRoaXMucm91bmRUaW1lIDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoTWF0Y2godGhpcy5wbGF5ZXIuaHAgPj0gdGhpcy5yaXZhbC5ocCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3RlcCBSYXBpZXIgd29ybGQgKGtlZXBzIHN0YXRpYyBhcmVuYSB3b3JsZCBhY3RpdmUpXG4gICAgdGhpcy5yYXBpZXJXb3JsZC5zdGVwKCk7XG5cbiAgICAvLyAxLiBMb2NhbCBwbGF5ZXIgY2FtZXJhICYgbW92ZW1lbnRcbiAgICB0aGlzLnVwZGF0ZUdhbWVwYWRDYW1lcmEoZHQpO1xuICAgIGNvbnN0IG1vdmUgPSB0aGlzLmdldExvY2FsTW92ZVZlY3RvcigpO1xuICAgIHRoaXMuc3RlcEZpZ2h0ZXJQaHlzaWNzKHRoaXMucGxheWVyLCBtb3ZlLngsIG1vdmUueiwgZHQpO1xuXG4gICAgLy8gMi4gUml2YWwgdXBkYXRlIChBSSBpbiBwcmFjdGljZSBtb2RlLCBuZXR3b3JrIHN5bmNlZCBpbiBQVlApXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2FpJykge1xuICAgICAgY29uc3QgYWlBY3QgPSB0aGlzLmFpLnVwZGF0ZSh0aGlzLnJpdmFsLCB0aGlzLnBsYXllciwgZHQsIChzZWFsTnVtKSA9PiB7XG4gICAgICAgIGNvbnN0IHMgPSBTRUFMU1tzZWFsTnVtIGFzIFNlYWxJZF07XG4gICAgICAgIGlmIChzKSB0cmlnZ2VyU2VhbFBvc2VWaXN1YWwodGhpcy5yaXZhbFZpcywgcy5jb2xvcik7XG4gICAgICB9KTtcbiAgICAgIGlmIChhaUFjdC5kYXNoKSB7XG4gICAgICAgIGNvbnN0IGRsZW4gPSBNYXRoLmh5cG90KGFpQWN0Lm1vdmVYLCBhaUFjdC5tb3ZlWikgfHwgMTtcbiAgICAgICAgdGhpcy5yaXZhbC5kYXNoRGlyID0geyB4OiBhaUFjdC5tb3ZlWCAvIGRsZW4sIHk6IDAsIHo6IGFpQWN0Lm1vdmVaIC8gZGxlbiB9O1xuICAgICAgICB0aGlzLnJpdmFsLmRhc2hUaW1lciA9IERBU0hfRFVSQVRJT047XG4gICAgICAgIHRoaXMucml2YWwuZGFzaENvb2xkb3duID0gREFTSF9DT09MRE9XTiArIDAuNDtcbiAgICAgIH1cbiAgICAgIGlmIChhaUFjdC5jYXN0VGVjaG5pcXVlKSB7XG4gICAgICAgIHRoaXMucml2YWwuc3Bpcml0IC09IGFpQWN0LmNhc3RUZWNobmlxdWUuc3Bpcml0Q29zdDtcbiAgICAgICAgY29uc3QgZHggPSB0aGlzLnBsYXllci5wb3MueCAtIHRoaXMucml2YWwucG9zLng7XG4gICAgICAgIGNvbnN0IGR6ID0gdGhpcy5wbGF5ZXIucG9zLnogLSB0aGlzLnJpdmFsLnBvcy56O1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHopIHx8IDE7XG4gICAgICAgIGNvbnN0IGRpcjogVmVjMyA9IHsgeDogZHggLyBkaXN0LCB5OiAwLjAyLCB6OiBkeiAvIGRpc3QgfTtcbiAgICAgICAgY29uc3Qgb3JpZ2luOiBWZWMzID0ge1xuICAgICAgICAgIHg6IHRoaXMucml2YWwucG9zLnggKyBkaXIueCAqIDEuMSxcbiAgICAgICAgICB5OiB0aGlzLnJpdmFsLnBvcy55ICsgMS4zLFxuICAgICAgICAgIHo6IHRoaXMucml2YWwucG9zLnogKyBkaXIueiAqIDEuMSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5leGVjdXRlVGVjaG5pcXVlKHRoaXMucml2YWwsIGFpQWN0LmNhc3RUZWNobmlxdWUsIG9yaWdpbiwgZGlyLCB0aGlzLnBsYXllci5wb3MsIGZhbHNlKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RlcEZpZ2h0ZXJQaHlzaWNzKHRoaXMucml2YWwsIGFpQWN0Lm1vdmVYLCBhaUFjdC5tb3ZlWiwgZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTbW9vdGhseSBkZWNheSByaXZhbCB0aW1lcnMgJiBicm9hZGNhc3QgbG9jYWwgc3RhdGUgYXQgfjI1SHpcbiAgICAgIGlmICh0aGlzLnJpdmFsLmNhc3RBbmltVGltZXIgPiAwKSB0aGlzLnJpdmFsLmNhc3RBbmltVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnJpdmFsLmNhc3RBbmltVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5yaXZhbC5oaXRGbGFzaCA+IDApIHRoaXMucml2YWwuaGl0Rmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLnJpdmFsLmhpdEZsYXNoIC0gZHQpO1xuICAgICAgdGhpcy5uZXRTeW5jQWNjdW0gKz0gZHQ7XG4gICAgICBpZiAodGhpcy5uZXRTeW5jQWNjdW0gPj0gMC4wNCAmJiB0aGlzLnJvb21TZXNzaW9uPy5jb25uZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5uZXRTeW5jQWNjdW0gPSAwO1xuICAgICAgICB0aGlzLnJvb21TZXNzaW9uLnNlbmQoe1xuICAgICAgICAgIHR5cGU6ICdzdGF0ZScsXG4gICAgICAgICAgcGF5bG9hZDoge1xuICAgICAgICAgICAgcG9zOiB0aGlzLnBsYXllci5wb3MsXG4gICAgICAgICAgICB2ZWw6IHRoaXMucGxheWVyLnZlbCxcbiAgICAgICAgICAgIHlhdzogdGhpcy5wbGF5ZXIueWF3LFxuICAgICAgICAgICAgaHA6IHRoaXMucGxheWVyLmhwLFxuICAgICAgICAgICAgc3Bpcml0OiB0aGlzLnBsYXllci5zcGlyaXQsXG4gICAgICAgICAgICBzZWFsczogdGhpcy5wbGF5ZXIuc2VhbFF1ZXVlLFxuICAgICAgICAgICAgc2hpZWxkVGltZXI6IHRoaXMucGxheWVyLnNoaWVsZFRpbWVyLFxuICAgICAgICAgICAgc2xvd1RpbWVyOiB0aGlzLnBsYXllci5zbG93VGltZXIsXG4gICAgICAgICAgICBkYXNoVGltZXI6IHRoaXMucGxheWVyLmRhc2hUaW1lcixcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBTdGVwIHByb2plY3RpbGVzICYgY29sbGlzaW9uIGFnYWluc3QgY292ZXIgb2JzdGFjbGVzIGFuZCBmaWdodGVyc1xuICAgIGNvbnN0IG9ic3RhY2xlcyA9IHRoaXMuZ2V0QWxsT2JzdGFjbGVzKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMudmZ4LnByb2plY3RpbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy52ZngucHJvamVjdGlsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBwLnBvcy5hZGRTY2FsZWRWZWN0b3IocC52ZWwsIGR0KTtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi5jb3B5KHAucG9zKTtcbiAgICAgIHAubWVzaC5yb3RhdGlvbi55ICs9IGR0ICogKHAuaXNVbHRpbWF0ZSA/IDE0IDogNik7XG5cbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC40NSkge1xuICAgICAgICB0aGlzLnZmeC5zcGF3bkJ1cnN0KFxuICAgICAgICAgIHsgeDogcC5wb3MueCwgeTogcC5wb3MueSwgejogcC5wb3MueiB9LFxuICAgICAgICAgIEVMRU1FTlRfQ09MT1JTW3AuZWxlbWVudF0sXG4gICAgICAgICAgMSxcbiAgICAgICAgICAyLjIsXG4gICAgICAgICAgMC42NSxcbiAgICAgICAgICAwLjhcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgbGV0IGhpdCA9IHAubGlmZSA8PSAwIHx8IHAucG9zLnkgPCAwLjEgfHwgTWF0aC5oeXBvdChwLnBvcy54LCBwLnBvcy56KSA+IHRoaXMuYXJlbmEucmFkaXVzICsgMjtcblxuICAgICAgLy8gT2JzdGFjbGUgY292ZXIgYmxvY2tpbmcgKFRpZlx1MDBGM24gQ29ydGFudGUgcGFzc2VzIG92ZXIgbG93IGNvdmVyLCBiYXNpYyBwcm9qZWN0aWxlcyBzdG9wIG9uIGNvdmVyISlcbiAgICAgIGlmICghaGl0ICYmICFwLmlzVWx0aW1hdGUpIHtcbiAgICAgICAgZm9yIChjb25zdCBvYiBvZiBvYnN0YWNsZXMpIHtcbiAgICAgICAgICBpZiAoXG4gICAgICAgICAgICBwLnBvcy54ICsgcC5yYWRpdXMgPiBvYi5taW5YICYmXG4gICAgICAgICAgICBwLnBvcy54IC0gcC5yYWRpdXMgPCBvYi5tYXhYICYmXG4gICAgICAgICAgICBwLnBvcy55ICsgcC5yYWRpdXMgPiBvYi5taW5ZICYmXG4gICAgICAgICAgICBwLnBvcy55IC0gcC5yYWRpdXMgPCBvYi5tYXhZICYmXG4gICAgICAgICAgICBwLnBvcy56ICsgcC5yYWRpdXMgPiBvYi5taW5aICYmXG4gICAgICAgICAgICBwLnBvcy56IC0gcC5yYWRpdXMgPCBvYi5tYXhaXG4gICAgICAgICAgKSB7XG4gICAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzaGllbGQnKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBGaWdodGVyIGNvbGxpc2lvblxuICAgICAgaWYgKCFoaXQpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gcC5vd25lcklkID09PSB0aGlzLnBsYXllci5pZCA/IHRoaXMucml2YWwgOiB0aGlzLnBsYXllcjtcbiAgICAgICAgY29uc3QgZHggPSBwLnBvcy54IC0gdGFyZ2V0LnBvcy54O1xuICAgICAgICBjb25zdCBkeSA9IHAucG9zLnkgLSAodGFyZ2V0LnBvcy55ICsgMS4wNSk7XG4gICAgICAgIGNvbnN0IGR6ID0gcC5wb3MueiAtIHRhcmdldC5wb3MuejtcbiAgICAgICAgY29uc3QgaGl0RGlzdCA9IHAucmFkaXVzICsgMC43MjtcbiAgICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5ICsgZHogKiBkeiA8PSBoaXREaXN0ICogaGl0RGlzdCkge1xuICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgY29uc3QgdmxlbiA9IE1hdGguaHlwb3QocC52ZWwueCwgcC52ZWwueikgfHwgMTtcbiAgICAgICAgICBjb25zdCBrYjogVmVjMyA9IHtcbiAgICAgICAgICAgIHg6IChwLnZlbC54IC8gdmxlbikgKiBwLmtub2NrYmFjayxcbiAgICAgICAgICAgIHk6IHAuaXNVbHRpbWF0ZSA/IDcuNSA6IDMuNSxcbiAgICAgICAgICAgIHo6IChwLnZlbC56IC8gdmxlbikgKiBwLmtub2NrYmFjayxcbiAgICAgICAgICB9O1xuICAgICAgICAgIGlmIChwLm93bmVySWQgPT09IHRoaXMucGxheWVyLmlkIHx8IHRoaXMubW9kZSA9PT0gJ2FpJykge1xuICAgICAgICAgICAgdGhpcy5pbmZsaWN0RGFtYWdlT25UYXJnZXQodGFyZ2V0LCBwLmRhbWFnZSwga2IsIDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaGl0KSB7XG4gICAgICAgIHRoaXMudmZ4LnNwYXduQnVyc3QoeyB4OiBwLnBvcy54LCB5OiBwLnBvcy55LCB6OiBwLnBvcy56IH0sIEVMRU1FTlRfQ09MT1JTW3AuZWxlbWVudF0sIDE0LCA3LjUsIDEuMSwgNik7XG4gICAgICAgIHRoaXMuc2NlbmUucmVtb3ZlKHAubWVzaCk7XG4gICAgICAgIHRoaXMudmZ4LnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBTdGVwIGFyZWEgZWZmZWN0cyAoVG9ybWVudGEgZGUgRnVlZ28sIFByaXNpXHUwMEYzbiBBY3VcdTAwRTF0aWNhLCBUZXJyZW1vdG8gZGUgUnVpbmFzKVxuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLnZmeC5hcmVhcykge1xuICAgICAgaWYgKCFhLmFwcGxpZWRIaXQgJiYgYS5saWZlIDwgYS5tYXhMaWZlIC0gMC4xOCAmJiBhLnRlY2huaXF1ZUlkICE9PSAncmFmYWdhX3ZlbG96Jykge1xuICAgICAgICBhLmFwcGxpZWRIaXQgPSB0cnVlO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSBhLm93bmVySWQgPT09IHRoaXMucGxheWVyLmlkID8gdGhpcy5yaXZhbCA6IHRoaXMucGxheWVyO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh0YXJnZXQucG9zLnggLSBhLnBvcy54LCB0YXJnZXQucG9zLnogLSBhLnBvcy56KTtcbiAgICAgICAgaWYgKGRpc3QgPD0gYS5yYWRpdXMgKyAwLjYpIHtcbiAgICAgICAgICBjb25zdCBueCA9ICh0YXJnZXQucG9zLnggLSBhLnBvcy54KSAvIChkaXN0IHx8IDEpO1xuICAgICAgICAgIGNvbnN0IG56ID0gKHRhcmdldC5wb3MueiAtIGEucG9zLnopIC8gKGRpc3QgfHwgMSk7XG4gICAgICAgICAgY29uc3Qgc2xvdyA9IGEudGVjaG5pcXVlSWQgPT09ICdwcmlzaW9uX2FjdWF0aWNhJyA/IDIuNCA6IDA7XG4gICAgICAgICAgY29uc3Qga2I6IFZlYzMgPSB7IHg6IG54ICogMTMsIHk6IGEudGVjaG5pcXVlSWQgPT09ICd0ZXJyZW1vdG9fcnVpbmFzJyA/IDguNSA6IDQuNSwgejogbnogKiAxMyB9O1xuICAgICAgICAgIGlmIChhLm93bmVySWQgPT09IHRoaXMucGxheWVyLmlkIHx8IHRoaXMubW9kZSA9PT0gJ2FpJykge1xuICAgICAgICAgICAgdGhpcy5pbmZsaWN0RGFtYWdlT25UYXJnZXQodGFyZ2V0LCBhLmRhbWFnZSwga2IsIHNsb3cpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudmZ4LnVwZGF0ZShkdCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2FtZXJhKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHwgdGhpcy5zY3JlZW4gPT09ICdsb2JieScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGNvbnN0IHIgPSAyMS41O1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KFxuICAgICAgICBNYXRoLnNpbih0aGlzLnRpdGxlT3JiaXRBbmdsZSkgKiByLFxuICAgICAgICA5LjIsXG4gICAgICAgIE1hdGguY29zKHRoaXMudGl0bGVPcmJpdEFuZ2xlKSAqIHJcbiAgICAgICk7XG4gICAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMS44LCAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBUaGlyZC1wZXJzb24gb3Zlci10aGUtc2hvdWxkZXIgYWdpbGUgY2FtZXJhXG4gICAgY29uc3QgY2FtRGlzdCA9IDYuMjtcbiAgICBjb25zdCBzaG91bGRlck9mZnNldCA9IDAuNzI7XG4gICAgY29uc3Qgc2luWSA9IE1hdGguc2luKHRoaXMuY2FtWWF3KTtcbiAgICBjb25zdCBjb3NZID0gTWF0aC5jb3ModGhpcy5jYW1ZYXcpO1xuICAgIGNvbnN0IHJpZ2h0WCA9IC1jb3NZO1xuICAgIGNvbnN0IHJpZ2h0WiA9IHNpblk7XG5cbiAgICBjb25zdCBkZXNpcmVkUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICB0aGlzLnBsYXllci5wb3MueCAtIHNpblkgKiBjYW1EaXN0ICogTWF0aC5jb3ModGhpcy5jYW1QaXRjaCkgKyByaWdodFggKiBzaG91bGRlck9mZnNldCxcbiAgICAgIHRoaXMucGxheWVyLnBvcy55ICsgMi4zNSArIE1hdGguc2luKHRoaXMuY2FtUGl0Y2gpICogY2FtRGlzdCxcbiAgICAgIHRoaXMucGxheWVyLnBvcy56IC0gY29zWSAqIGNhbURpc3QgKiBNYXRoLmNvcyh0aGlzLmNhbVBpdGNoKSArIHJpZ2h0WiAqIHNob3VsZGVyT2Zmc2V0XG4gICAgKTtcbiAgICBkZXNpcmVkUG9zLnkgPSBNYXRoLm1heCgxLjAsIGRlc2lyZWRQb3MueSk7XG5cbiAgICBjb25zdCBkZXNpcmVkTG9vayA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgdGhpcy5wbGF5ZXIucG9zLnggKyBzaW5ZICogMTQsXG4gICAgICB0aGlzLnBsYXllci5wb3MueSArIDEuNTUgLSBNYXRoLnNpbih0aGlzLmNhbVBpdGNoKSAqIDYuNSxcbiAgICAgIHRoaXMucGxheWVyLnBvcy56ICsgY29zWSAqIDE0XG4gICAgKTtcblxuICAgIHRoaXMuY2FtUG9zU21vb3RoLmxlcnAoZGVzaXJlZFBvcywgTWF0aC5taW4oMSwgZHQgKiAxNCkpO1xuICAgIHRoaXMuY2FtTG9va1Ntb290aC5sZXJwKGRlc2lyZWRMb29rLCBNYXRoLm1pbigxLCBkdCAqIDE2KSk7XG5cbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jb3B5KHRoaXMuY2FtUG9zU21vb3RoKTtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWUgPiAwKSB7XG4gICAgICB0aGlzLnNoYWtlVGltZSA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lIC0gZHQpO1xuICAgICAgY29uc3QgcyA9IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWUgLyAwLjM1KTtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnggKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogcztcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnkgKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogcztcbiAgICB9XG4gICAgdGhpcy5jYW1lcmEubG9va0F0KHRoaXMuY2FtTG9va1Ntb290aCk7XG4gIH1cblxuICBwcml2YXRlIGlzQ3Jvc3NoYWlyT25SaXZhbCgpOiBib29sZWFuIHtcbiAgICBjb25zdCB0b1JpdmFsID0gbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICB0aGlzLnJpdmFsLnBvcy54IC0gdGhpcy5jYW1lcmEucG9zaXRpb24ueCxcbiAgICAgIHRoaXMucml2YWwucG9zLnkgKyAxLjEgLSB0aGlzLmNhbWVyYS5wb3NpdGlvbi55LFxuICAgICAgdGhpcy5yaXZhbC5wb3MueiAtIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnpcbiAgICApLm5vcm1hbGl6ZSgpO1xuICAgIGNvbnN0IGNhbUZ3ZCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgdGhpcy5jYW1lcmEuZ2V0V29ybGREaXJlY3Rpb24oY2FtRndkKTtcbiAgICByZXR1cm4gY2FtRndkLmRvdCh0b1JpdmFsKSA+IDAuOTY1O1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlID0gKHRpbWU6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmFuaW1hdGUpO1xuICAgIHRoaXMudGltZXIudXBkYXRlKHRpbWUpO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4odGhpcy50aW1lci5nZXREZWx0YSgpLCAwLjA1KTtcblxuICAgIHRoaXMuYWNjdW11bGF0b3IgKz0gZHQ7XG4gICAgd2hpbGUgKHRoaXMuYWNjdW11bGF0b3IgPj0gRklYRURfRFQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oRklYRURfRFQpO1xuICAgICAgdGhpcy5hY2N1bXVsYXRvciAtPSBGSVhFRF9EVDtcbiAgICB9XG5cbiAgICB1cGRhdGVGaWdodGVyVmlzdWFsKHRoaXMucGxheWVyVmlzLCB0aGlzLnBsYXllciwgdGhpcy5jYW1lcmEsIGR0KTtcbiAgICB1cGRhdGVGaWdodGVyVmlzdWFsKHRoaXMucml2YWxWaXMsIHRoaXMucml2YWwsIHRoaXMuY2FtZXJhLCBkdCk7XG4gICAgdGhpcy51cGRhdGVDYW1lcmEoZHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudWkudXBkYXRlSHVkKFxuICAgICAgICB0aGlzLnBsYXllcixcbiAgICAgICAgdGhpcy5yaXZhbCxcbiAgICAgICAgdGhpcy5tb2RlLFxuICAgICAgICB0aGlzLnJvb21TZXNzaW9uPy5yb29tQ29kZSA/PyBudWxsLFxuICAgICAgICB0aGlzLnJvdW5kVGltZSxcbiAgICAgICAgdGhpcy5zdGF0cyxcbiAgICAgICAgdGhpcy5wb2ludGVyTG9ja2VkLFxuICAgICAgICB0aGlzLmlzQ3Jvc3NoYWlyT25SaXZhbCgpXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfTtcblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zdGF0cy5kYW1hZ2VEZWFsdCksXG4gICAgICBsaXZlczogdGhpcy5wbGF5ZXIuYWxpdmUgPyAxIDogMCxcbiAgICAgIHJvb21Db2RlOiB0aGlzLnJvb21TZXNzaW9uPy5yb29tQ29kZSA/PyBudWxsLFxuICAgICAgcGxheWVyTmFtZTogdGhpcy5nZXREaXNwbGF5TmFtZSgpLFxuICAgICAgbG9iYnk6IHRoaXMuZ2V0TG9iYnlTbmFwc2hvdCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE51bWJlcih0aGlzLnBsYXllci5wb3MueC50b0ZpeGVkKDIpKSxcbiAgICAgICAgeTogTnVtYmVyKHRoaXMucGxheWVyLnBvcy55LnRvRml4ZWQoMikpLFxuICAgICAgICB6OiBOdW1iZXIodGhpcy5wbGF5ZXIucG9zLnoudG9GaXhlZCgyKSksXG4gICAgICAgIGhwOiBNYXRoLnJvdW5kKHRoaXMucGxheWVyLmhwKSxcbiAgICAgICAgc3Bpcml0OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyLnNwaXJpdCksXG4gICAgICAgIHNlYWxzOiBbLi4udGhpcy5wbGF5ZXIuc2VhbFF1ZXVlXSxcbiAgICAgIH0sXG4gICAgICByaXZhbDoge1xuICAgICAgICB4OiBOdW1iZXIodGhpcy5yaXZhbC5wb3MueC50b0ZpeGVkKDIpKSxcbiAgICAgICAgeTogTnVtYmVyKHRoaXMucml2YWwucG9zLnkudG9GaXhlZCgyKSksXG4gICAgICAgIHo6IE51bWJlcih0aGlzLnJpdmFsLnBvcy56LnRvRml4ZWQoMikpLFxuICAgICAgICBocDogTWF0aC5yb3VuZCh0aGlzLnJpdmFsLmhwKSxcbiAgICAgIH0sXG4gICAgICBzdGF0czogeyAuLi50aGlzLnN0YXRzIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBsaXZlczogMSxcbiAgICAgICAgcm9vbUNvZGU6IG51bGwsXG4gICAgICAgIHBsYXllck5hbWU6IHRoaXMuZ2V0RGlzcGxheU5hbWUoKSxcbiAgICAgICAgbG9iYnk6IG51bGwsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwLCB6OiAxMy41LCBocDogMTAwLCBzcGlyaXQ6IDEwMCwgc2VhbHM6IFtdIH0sXG4gICAgICAgIHJpdmFsOiB7IHg6IDAsIHk6IDAsIHo6IC0xMy41LCBocDogMTAwIH0sXG4gICAgICAgIHN0YXRzOiB7IC4uLnRoaXMuc3RhdHMgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBGSVhFRF9EVCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKEZJWEVEX0RUKTtcbiAgICAgICAgfVxuICAgICAgICB1cGRhdGVGaWdodGVyVmlzdWFsKHRoaXMucGxheWVyVmlzLCB0aGlzLnBsYXllciwgdGhpcy5jYW1lcmEsIEZJWEVEX0RUKTtcbiAgICAgICAgdXBkYXRlRmlnaHRlclZpc3VhbCh0aGlzLnJpdmFsVmlzLCB0aGlzLnJpdmFsLCB0aGlzLmNhbWVyYSwgRklYRURfRFQpO1xuICAgICAgICB0aGlzLnVwZGF0ZUNhbWVyYShGSVhFRF9EVCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0QWlNYXRjaDogKCkgPT4gdGhpcy5zdGFydEFpTWF0Y2goKSxcbiAgICAgIGNyZWF0ZVByaXZhdGVSb29tOiAoKSA9PiB0aGlzLmNyZWF0ZVByaXZhdGVSb29tKCksXG4gICAgICBqb2luUHJpdmF0ZVJvb206IChjb2RlOiBzdHJpbmcpID0+IHRoaXMuam9pblByaXZhdGVSb29tKGNvZGUpLFxuICAgICAgY2FzdFRlY2huaXF1ZUJ5SWQ6IChpZDogc3RyaW5nKSA9PiB7XG4gICAgICAgIGNvbnN0IHRlY2ggPSBURUNITklRVUVTLmZpbmQoKHQpID0+IHQuaWQgPT09IGlkKTtcbiAgICAgICAgaWYgKCF0ZWNoKSByZXR1cm4gZmFsc2U7XG4gICAgICAgIHJldHVybiB0aGlzLmNhc3RMb2NhbFRlY2huaXF1ZSh0ZWNoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IFNvbWJyYVNlbGxvc0dhbWUoKTtcbmdhbWUuaW5pdCgpLmNhdGNoKChlcnIpID0+IHtcbiAgY29uc29sZS5lcnJvcignRXJyb3IgaW5pY2lhbmRvIFNvbWJyYSB5IFNlbGxvczonLCBlcnIpO1xufSk7XG4iLCAiaW1wb3J0IHsgRWxlbWVudFR5cGUsIFNlYWxEZWYsIFNlYWxJZCwgVGVjaG5pcXVlRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBFTEVNRU5UX0NPTE9SUzogUmVjb3JkPEVsZW1lbnRUeXBlLCBzdHJpbmc+ID0ge1xuICBmdWVnbzogJyNmOTczMTYnLFxuICBhZ3VhOiAnIzM4YmRmOCcsXG4gIHRpZXJyYTogJyNkOTc3MDYnLFxuICBhaXJlOiAnIzY3ZThmOScsXG59O1xuXG5leHBvcnQgY29uc3QgRUxFTUVOVF9MQUJFTFM6IFJlY29yZDxFbGVtZW50VHlwZSwgc3RyaW5nPiA9IHtcbiAgZnVlZ286ICdGdWVnbycsXG4gIGFndWE6ICdBZ3VhJyxcbiAgdGllcnJhOiAnVGllcnJhJyxcbiAgYWlyZTogJ0FpcmUnLFxufTtcblxuZXhwb3J0IGNvbnN0IFNFQUxTOiBSZWNvcmQ8U2VhbElkLCBTZWFsRGVmPiA9IHtcbiAgMTogeyBpZDogMSwgbmFtZTogJ1RpZ3JlJywgZ2x5cGg6ICdcdTg2NEUnLCBjb2xvcjogJyNmYjkyM2MnIH0sXG4gIDI6IHsgaWQ6IDIsIG5hbWU6ICdTZXJwaWVudGUnLCBnbHlwaDogJ1x1ODZDNycsIGNvbG9yOiAnIzM0ZDM5OScgfSxcbiAgMzogeyBpZDogMywgbmFtZTogJ0RyYWdcdTAwRjNuJywgZ2x5cGg6ICdcdTlGOEQnLCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gIDQ6IHsgaWQ6IDQsIG5hbWU6ICdBdmUnLCBnbHlwaDogJ1x1OUNFNScsIGNvbG9yOiAnI2E1ZjNmYycgfSxcbiAgNTogeyBpZDogNSwgbmFtZTogJ1Rvcm8nLCBnbHlwaDogJ1x1NzI1QicsIGNvbG9yOiAnI2Y1OWUwYicgfSxcbiAgNjogeyBpZDogNiwgbmFtZTogJ01vbm8nLCBnbHlwaDogJ1x1NzMzRicsIGNvbG9yOiAnI2MwODRmYycgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTRUFMX0xJU1Q6IFNlYWxEZWZbXSA9IFtcbiAgU0VBTFNbMV0sXG4gIFNFQUxTWzJdLFxuICBTRUFMU1szXSxcbiAgU0VBTFNbNF0sXG4gIFNFQUxTWzVdLFxuICBTRUFMU1s2XSxcbl07XG5cbmV4cG9ydCBjb25zdCBURUNITklRVUVTOiBUZWNobmlxdWVEZWZbXSA9IFtcbiAgLy8gMi1zZWFsIEJhc2ljIFRlY2huaXF1ZXNcbiAge1xuICAgIGlkOiAnYm9sYV9pZ25lYScsXG4gICAgbmFtZTogJ0JvbGEgXHUwMENEZ25lYScsXG4gICAgZWxlbWVudDogJ2Z1ZWdvJyxcbiAgICB0aWVyOiAnYmFzaWNhJyxcbiAgICBzZWFsczogWzEsIDNdLFxuICAgIHNwaXJpdENvc3Q6IDE4LFxuICAgIGRhbWFnZTogMjIsXG4gICAgZGVzY3JpcHRpb246ICdMYW56YSB1biBwcm95ZWN0aWwgYXJkaWVudGUgZGUgZ3JhbiB2ZWxvY2lkYWQgcXVlIGV4cGxvdGEgYWwgaW1wYWN0YXIuJyxcbiAgICBjb2xvcjogRUxFTUVOVF9DT0xPUlMuZnVlZ28sXG4gIH0sXG4gIHtcbiAgICBpZDogJ29uZGFfY29ydGFudGUnLFxuICAgIG5hbWU6ICdPbmRhIENvcnRhbnRlJyxcbiAgICBlbGVtZW50OiAnYWd1YScsXG4gICAgdGllcjogJ2Jhc2ljYScsXG4gICAgc2VhbHM6IFszLCAyXSxcbiAgICBzcGlyaXRDb3N0OiAyMCxcbiAgICBkYW1hZ2U6IDE4LFxuICAgIGRlc2NyaXB0aW9uOiAnTGliZXJhIHVuYSBvbGVhZGEgY3JlY2llbnRlIGRlIGFndWEgYSBtZWRpYSBkaXN0YW5jaWEgY29uIGZ1ZXJ0ZSBlbXB1amUuJyxcbiAgICBjb2xvcjogRUxFTUVOVF9DT0xPUlMuYWd1YSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbXVyb19wZXRyZW8nLFxuICAgIG5hbWU6ICdNdXJvIFBcdTAwRTl0cmVvJyxcbiAgICBlbGVtZW50OiAndGllcnJhJyxcbiAgICB0aWVyOiAnYmFzaWNhJyxcbiAgICBzZWFsczogWzUsIDZdLFxuICAgIHNwaXJpdENvc3Q6IDIyLFxuICAgIGRhbWFnZTogMCxcbiAgICBkZXNjcmlwdGlvbjogJ0FsemEgdW4gbXVybyBkZSBwaWVkcmEgdGVtcG9yYWwgZnJlbnRlIGEgdGkgeSBvdG9yZ2EgdW4gZXNjdWRvIHByb3RlY3RvciBkZSAyIHMuJyxcbiAgICBjb2xvcjogRUxFTUVOVF9DT0xPUlMudGllcnJhLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyYWZhZ2FfdmVsb3onLFxuICAgIG5hbWU6ICdSXHUwMEUxZmFnYSBWZWxveicsXG4gICAgZWxlbWVudDogJ2FpcmUnLFxuICAgIHRpZXI6ICdiYXNpY2EnLFxuICAgIHNlYWxzOiBbNCwgMV0sXG4gICAgc3Bpcml0Q29zdDogMTYsXG4gICAgZGFtYWdlOiAxNCxcbiAgICBkZXNjcmlwdGlvbjogJ0ltcHVsc28gYVx1MDBFOXJlbyBmdWxtaW5hbnRlIHF1ZSByZXBlbGUgZW5lbWlnb3MgY2VyY2Fub3MgeSB0ZSBwZXJtaXRlIGVzcXVpdmFyLicsXG4gICAgY29sb3I6IEVMRU1FTlRfQ09MT1JTLmFpcmUsXG4gIH0sXG5cbiAgLy8gNC1zZWFsIFVsdGltYXRlIFRlY2huaXF1ZXNcbiAge1xuICAgIGlkOiAndG9ybWVudGFfZnVlZ28nLFxuICAgIG5hbWU6ICdUb3JtZW50YSBkZSBGdWVnbycsXG4gICAgZWxlbWVudDogJ2Z1ZWdvJyxcbiAgICB0aWVyOiAnZGVmaW5pdGl2YScsXG4gICAgc2VhbHM6IFsxLCAzLCAxLCA0XSxcbiAgICBzcGlyaXRDb3N0OiA1MixcbiAgICBkYW1hZ2U6IDQ0LFxuICAgIGRlc2NyaXB0aW9uOiAnSW52b2NhIHVuIHBpbGFyIGluZmVybmFsIHkgbGx1dmlhIGRlIGJyYXNhcyBlbiBlbCBvYmpldGl2byBjYXVzYW5kbyBkYVx1MDBGMW8gbWFzaXZvLicsXG4gICAgY29sb3I6ICcjZWY0NDQ0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJpc2lvbl9hY3VhdGljYScsXG4gICAgbmFtZTogJ1ByaXNpXHUwMEYzbiBBY3VcdTAwRTF0aWNhJyxcbiAgICBlbGVtZW50OiAnYWd1YScsXG4gICAgdGllcjogJ2RlZmluaXRpdmEnLFxuICAgIHNlYWxzOiBbMywgMiwgMywgNl0sXG4gICAgc3Bpcml0Q29zdDogNDgsXG4gICAgZGFtYWdlOiAzNixcbiAgICBkZXNjcmlwdGlvbjogJ0VuY2llcnJhIGFsIHJpdmFsIGVuIHVuIHZcdTAwRjNydGljZSBkZSBhZ3VhIGEgcHJlc2lcdTAwRjNuIHF1ZSBsbyByYWxlbnRpemEgZ3JhdmVtZW50ZS4nLFxuICAgIGNvbG9yOiAnIzBlYTVlOScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlcnJlbW90b19ydWluYXMnLFxuICAgIG5hbWU6ICdUZXJyZW1vdG8gZGUgUnVpbmFzJyxcbiAgICBlbGVtZW50OiAndGllcnJhJyxcbiAgICB0aWVyOiAnZGVmaW5pdGl2YScsXG4gICAgc2VhbHM6IFs1LCA2LCA1LCAyXSxcbiAgICBzcGlyaXRDb3N0OiA1MCxcbiAgICBkYW1hZ2U6IDQyLFxuICAgIGRlc2NyaXB0aW9uOiAnRGVzYXRhIHVuYSBvbmRhIHNcdTAwRURzbWljYSBjb24gYWd1amFzIGRlIHBpZWRyYSBxdWUgZGVycmliYSBhIGN1YWxxdWllciByaXZhbCBlbiBhbGNhbmNlLicsXG4gICAgY29sb3I6ICcjY2E4YTA0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGlmb25fY29ydGFudGUnLFxuICAgIG5hbWU6ICdUaWZcdTAwRjNuIENvcnRhbnRlJyxcbiAgICBlbGVtZW50OiAnYWlyZScsXG4gICAgdGllcjogJ2RlZmluaXRpdmEnLFxuICAgIHNlYWxzOiBbNCwgMSwgNCwgM10sXG4gICAgc3Bpcml0Q29zdDogNDgsXG4gICAgZGFtYWdlOiA0MCxcbiAgICBkZXNjcmlwdGlvbjogJ0Rlc2VuY2FkZW5hIHVuIGNpY2xcdTAwRjNuIGVzcGlyYWwgcXVlIGF0cmF2aWVzYSBsYSBhcmVuYSBjb24gZW1wdWplIGFycm9sbGFkb3IuJyxcbiAgICBjb2xvcjogJyMyMmQzZWUnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmRFeGFjdFRlY2huaXF1ZShxdWV1ZTogU2VhbElkW10pOiBUZWNobmlxdWVEZWYgfCBudWxsIHtcbiAgaWYgKHF1ZXVlLmxlbmd0aCAhPT0gMiAmJiBxdWV1ZS5sZW5ndGggIT09IDQpIHJldHVybiBudWxsO1xuICBmb3IgKGNvbnN0IHRlY2ggb2YgVEVDSE5JUVVFUykge1xuICAgIGlmICh0ZWNoLnNlYWxzLmxlbmd0aCA9PT0gcXVldWUubGVuZ3RoICYmIHRlY2guc2VhbHMuZXZlcnkoKHMsIGkpID0+IHMgPT09IHF1ZXVlW2ldKSkge1xuICAgICAgcmV0dXJuIHRlY2g7XG4gICAgfVxuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZmluZFByZWZpeFRlY2huaXF1ZXMocXVldWU6IFNlYWxJZFtdKTogVGVjaG5pcXVlRGVmW10ge1xuICBpZiAocXVldWUubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG4gIHJldHVybiBURUNITklRVUVTLmZpbHRlcihcbiAgICAodCkgPT4gdC5zZWFscy5sZW5ndGggPj0gcXVldWUubGVuZ3RoICYmIHF1ZXVlLmV2ZXJ5KChzLCBpKSA9PiB0LnNlYWxzW2ldID09PSBzKVxuICApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U2VhbENvbWJvKHNlYWxzOiBTZWFsSWRbXSk6IHN0cmluZyB7XG4gIHJldHVybiBzZWFscy5tYXAoKHMpID0+IGAke3N9OiR7U0VBTFNbc10ubmFtZX1gKS5qb2luKCcgXHUyMTkyICcpO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB0eXBlIFJBUElFUl9OUyBmcm9tICdAZGltZm9yZ2UvcmFwaWVyM2QtY29tcGF0JztcbmltcG9ydCB7IE9ic3RhY2xlQm94IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQXJlbmFEYXRhIHtcbiAgZ3JvdXA6IFRIUkVFLkdyb3VwO1xuICBvYnN0YWNsZXM6IE9ic3RhY2xlQm94W107XG4gIHJhZGl1czogbnVtYmVyO1xuICBzdG9uZU1hdGVyaWFsOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgYnJhemllckZsYW1lczogVEhSRUUuTWVzaFtdO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gYnVpbGRSdWluc0FyZW5hKFxuICBzY2VuZTogVEhSRUUuU2NlbmUsXG4gIFJBUElFUjogdHlwZW9mIFJBUElFUl9OUyxcbiAgd29ybGQ6IFJBUElFUl9OUy5Xb3JsZFxuKTogUHJvbWlzZTxBcmVuYURhdGE+IHtcbiAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgY29uc3Qgb2JzdGFjbGVzOiBPYnN0YWNsZUJveFtdID0gW107XG4gIGNvbnN0IGJyYXppZXJGbGFtZXM6IFRIUkVFLk1lc2hbXSA9IFtdO1xuICBjb25zdCByYWRpdXMgPSAyNS41O1xuXG4gIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gIGNvbnN0IGdsdGZMb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuXG4gIGNvbnN0IGxvYWRUZXggPSAodXJsOiBzdHJpbmcsIGlzQ29sb3I6IGJvb2xlYW4sIHJlcGVhdCA9IDEpOiBUSFJFRS5UZXh0dXJlID0+IHtcbiAgICBjb25zdCB0ID0gdGV4TG9hZGVyLmxvYWQodXJsKTtcbiAgICB0LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgdC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgIHQucmVwZWF0LnNldChyZXBlYXQsIHJlcGVhdCk7XG4gICAgaWYgKGlzQ29sb3IpIHtcbiAgICAgIHQuY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIH1cbiAgICB0LmFuaXNvdHJvcHkgPSA0O1xuICAgIHJldHVybiB0O1xuICB9O1xuXG4gIGNvbnN0IGZsb29yQWxiZWRvID0gbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3J1aW5fZmxvb3IucG5nJywgdHJ1ZSwgMTIpO1xuICBjb25zdCBmbG9vck5vcm1hbCA9IGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9ydWluX2Zsb29yX25vcm1hbC5wbmcnLCBmYWxzZSwgMTIpO1xuICBjb25zdCBmbG9vclJvdWdoID0gbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3J1aW5fZmxvb3Jfcm91Z2huZXNzLnBuZycsIGZhbHNlLCAxMik7XG5cbiAgY29uc3Qgc3RvbmVBbGJlZG8gPSBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvcnVpbl9zdG9uZS5wbmcnLCB0cnVlLCAxLjUpO1xuICBjb25zdCBzdG9uZU5vcm1hbCA9IGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9ydWluX3N0b25lX25vcm1hbC5wbmcnLCBmYWxzZSwgMS41KTtcbiAgY29uc3Qgc3RvbmVSb3VnaCA9IGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9ydWluX3N0b25lX3JvdWdobmVzcy5wbmcnLCBmYWxzZSwgMS41KTtcblxuICBjb25zdCBzdG9uZU1hdGVyaWFsID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICBtYXA6IHN0b25lQWxiZWRvLFxuICAgIG5vcm1hbE1hcDogc3RvbmVOb3JtYWwsXG4gICAgbm9ybWFsU2NhbGU6IG5ldyBUSFJFRS5WZWN0b3IyKDAuODUsIDAuODUpLFxuICAgIHJvdWdobmVzc01hcDogc3RvbmVSb3VnaCxcbiAgICByb3VnaG5lc3M6IDAuOSxcbiAgICBtZXRhbG5lc3M6IDAuMDUsXG4gIH0pO1xuXG4gIC8vIDEuIENvdXJ0eWFyZCBzdG9uZSBmbG9vciAob2N0YWdvbmFsLWNpcmN1bGFyIHJhaXNlZCBhbmNpZW50IHJ1aW4gcGxhdGZvcm0pXG4gIGNvbnN0IGZsb29yTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICBtYXA6IGZsb29yQWxiZWRvLFxuICAgIG5vcm1hbE1hcDogZmxvb3JOb3JtYWwsXG4gICAgbm9ybWFsU2NhbGU6IG5ldyBUSFJFRS5WZWN0b3IyKDAuNywgMC43KSxcbiAgICByb3VnaG5lc3NNYXA6IGZsb29yUm91Z2gsXG4gICAgcm91Z2huZXNzOiAwLjkyLFxuICAgIG1ldGFsbmVzczogMC4wNCxcbiAgfSk7XG5cbiAgY29uc3QgZmxvb3JHZW8gPSBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeShyYWRpdXMgKyAxLjUsIHJhZGl1cyArIDIuOCwgMS40LCAyNCk7XG4gIGNvbnN0IGZsb29yTWVzaCA9IG5ldyBUSFJFRS5NZXNoKGZsb29yR2VvLCBmbG9vck1hdCk7XG4gIGZsb29yTWVzaC5wb3NpdGlvbi55ID0gLTAuNztcbiAgZmxvb3JNZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICBncm91cC5hZGQoZmxvb3JNZXNoKTtcblxuICAvLyBTdWJ0bGUgY2FydmVkIGVsZW1lbnRhbCBtZWRhbGxpb24gcmluZyBhdCBhcmVuYSBjZW50ZXJcbiAgY29uc3QgcmluZ0dlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoNC4yLCA0LjY1LCAzMik7XG4gIGNvbnN0IHJpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgIGNvbG9yOiAweGQ0YTk1YSxcbiAgICBlbWlzc2l2ZTogMHg0YjMxMTIsXG4gICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuNDUsXG4gICAgcm91Z2huZXNzOiAwLjY1LFxuICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gIH0pO1xuICBjb25zdCBjZW50ZXJSaW5nID0gbmV3IFRIUkVFLk1lc2gocmluZ0dlbywgcmluZ01hdCk7XG4gIGNlbnRlclJpbmcucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgY2VudGVyUmluZy5wb3NpdGlvbi55ID0gMC4wMjU7XG4gIGNlbnRlclJpbmcucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gIGdyb3VwLmFkZChjZW50ZXJSaW5nKTtcblxuICAvLyBSYXBpZXIgc3RhdGljIGdyb3VuZCBjb2xsaWRlclxuICBjb25zdCBncm91bmRCb2R5ID0gd29ybGQuY3JlYXRlUmlnaWRCb2R5KFJBUElFUi5SaWdpZEJvZHlEZXNjLmZpeGVkKCkuc2V0VHJhbnNsYXRpb24oMCwgLTAuNSwgMCkpO1xuICB3b3JsZC5jcmVhdGVDb2xsaWRlcihSQVBJRVIuQ29sbGlkZXJEZXNjLmN1Ym9pZChyYWRpdXMgKyA0LCAwLjUsIHJhZGl1cyArIDQpLCBncm91bmRCb2R5KTtcblxuICAvLyAyLiBUd2lsaWdodCBtb3VudGFpbiBza3kgZG9tZSArIGRpc3RhbnQgbW91bnRhaW4gc2lsaG91ZXR0ZXNcbiAgY29uc3Qgc2t5R2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDE0MCwgMjQsIDE2KTtcbiAgY29uc3Qgc2t5TWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICBzaWRlOiBUSFJFRS5CYWNrU2lkZSxcbiAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB1bmlmb3Jtczoge1xuICAgICAgdG9wQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweDE0MWIzMCkgfSxcbiAgICAgIG1pZENvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHgzYTJlNDcpIH0sXG4gICAgICBob3Jpem9uQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGQ5ODc1MikgfSxcbiAgICB9LFxuICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZFBvcztcbiAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgdmVjNCB3cCA9IG1vZGVsTWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgdldvcmxkUG9zID0gd3AueHl6O1xuICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiB2aWV3TWF0cml4ICogd3A7XG4gICAgICB9XG4gICAgYCxcbiAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgdW5pZm9ybSB2ZWMzIHRvcENvbG9yO1xuICAgICAgdW5pZm9ybSB2ZWMzIG1pZENvbG9yO1xuICAgICAgdW5pZm9ybSB2ZWMzIGhvcml6b25Db2xvcjtcbiAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgIGZsb2F0IGggPSBub3JtYWxpemUodldvcmxkUG9zKS55O1xuICAgICAgICB2ZWMzIGNvbCA9IG1peChob3Jpem9uQ29sb3IsIG1pZENvbG9yLCBzbW9vdGhzdGVwKC0wLjA1LCAwLjI1LCBoKSk7XG4gICAgICAgIGNvbCA9IG1peChjb2wsIHRvcENvbG9yLCBzbW9vdGhzdGVwKDAuMjIsIDAuNzIsIGgpKTtcbiAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDEuMCk7XG4gICAgICB9XG4gICAgYCxcbiAgfSk7XG4gIGdyb3VwLmFkZChuZXcgVEhSRUUuTWVzaChza3lHZW8sIHNreU1hdCkpO1xuXG4gIC8vIERpc3RhbnQgbG93LXBvbHkgbW91bnRhaW4gcmluZyBvdXRzaWRlIHRoZSBhcmVuYVxuICBjb25zdCBtdE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgY29sb3I6IDB4MjYyMzM0LFxuICAgIHJvdWdobmVzczogMC45OCxcbiAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgfSk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgIGNvbnN0IGFuZyA9IChpIC8gMTgpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgZGlzdCA9IDYyICsgKGkgJSAzKSAqIDE0O1xuICAgIGNvbnN0IGggPSAxOCArIChpICUgNCkgKiA5O1xuICAgIGNvbnN0IHIgPSAxNCArIChpICUgMykgKiA2O1xuICAgIGNvbnN0IGNvbmUgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KHIsIGgsIDUpLCBtdE1hdCk7XG4gICAgY29uZS5wb3NpdGlvbi5zZXQoTWF0aC5jb3MoYW5nKSAqIGRpc3QsIGggKiAwLjQyIC0gNCwgTWF0aC5zaW4oYW5nKSAqIGRpc3QpO1xuICAgIGNvbmUucm90YXRpb24ueSA9IGFuZyAqIDEuNztcbiAgICBncm91cC5hZGQoY29uZSk7XG4gIH1cblxuICAvLyAzLiBMb2FkIEdMQiBydWluIG1vZGVsc1xuICBjb25zdCBbcGlsbGFyR2x0Ziwgd2FsbEdsdGYsIGFyY2hHbHRmXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBnbHRmTG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9ydWluX3BpbGxhci5nbGInKSxcbiAgICBnbHRmTG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9ydWluX3dhbGwuZ2xiJyksXG4gICAgZ2x0ZkxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMvcnVpbl9hcmNoLmdsYicpLFxuICBdKTtcblxuICBjb25zdCBhcHBseVN0b25lUGJyID0gKHJvb3Q6IFRIUkVFLk9iamVjdDNEKSA9PiB7XG4gICAgcm9vdC50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICAgIGlmICgoY2hpbGQgYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgIGNvbnN0IG1lc2ggPSBjaGlsZCBhcyBUSFJFRS5NZXNoO1xuICAgICAgICBtZXNoLm1hdGVyaWFsID0gc3RvbmVNYXRlcmlhbDtcbiAgICAgICAgbWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfTtcblxuICBhcHBseVN0b25lUGJyKHBpbGxhckdsdGYuc2NlbmUpO1xuICBhcHBseVN0b25lUGJyKHdhbGxHbHRmLnNjZW5lKTtcbiAgYXBwbHlTdG9uZVBicihhcmNoR2x0Zi5zY2VuZSk7XG5cbiAgY29uc3QgcmVnaXN0ZXJTdGF0aWNCb3ggPSAoaWQ6IHN0cmluZywgY3g6IG51bWJlciwgY3k6IG51bWJlciwgY3o6IG51bWJlciwgaHg6IG51bWJlciwgaHk6IG51bWJlciwgaHo6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IHJiID0gd29ybGQuY3JlYXRlUmlnaWRCb2R5KFJBUElFUi5SaWdpZEJvZHlEZXNjLmZpeGVkKCkuc2V0VHJhbnNsYXRpb24oY3gsIGN5LCBjeikpO1xuICAgIHdvcmxkLmNyZWF0ZUNvbGxpZGVyKFJBUElFUi5Db2xsaWRlckRlc2MuY3Vib2lkKGh4LCBoeSwgaHopLCByYik7XG4gICAgb2JzdGFjbGVzLnB1c2goe1xuICAgICAgaWQsXG4gICAgICBtaW5YOiBjeCAtIGh4LFxuICAgICAgbWF4WDogY3ggKyBoeCxcbiAgICAgIG1pblk6IGN5IC0gaHksXG4gICAgICBtYXhZOiBjeSArIGh5LFxuICAgICAgbWluWjogY3ogLSBoeixcbiAgICAgIG1heFo6IGN6ICsgaHosXG4gICAgfSk7XG4gIH07XG5cbiAgLy8gNC4gR3JhbmQgVGVtcGxlIEFyY2h3YXlzIG9uIE5vcnRoICYgU291dGggbGFuZG1hcmtzIChrZWVwcyBvcGVuaW5nIGNlbnRlciBzaWdodGxpbmUgY29tcGxldGVseSBjbGVhciEpXG4gIGNvbnN0IGFyY2hQb3NpdGlvbnMgPSBbXG4gICAgeyB4OiAwLCB6OiAtMjIuNSwgcm90WTogMCB9LFxuICAgIHsgeDogMCwgejogMjIuNSwgcm90WTogTWF0aC5QSSB9LFxuICBdO1xuICBhcmNoUG9zaXRpb25zLmZvckVhY2goKGFwLCBpZHgpID0+IHtcbiAgICBjb25zdCBjbG9uZSA9IGFyY2hHbHRmLnNjZW5lLmNsb25lKHRydWUpO1xuICAgIGNsb25lLnBvc2l0aW9uLnNldChhcC54LCAwLCBhcC56KTtcbiAgICBjbG9uZS5yb3RhdGlvbi55ID0gYXAucm90WTtcbiAgICBncm91cC5hZGQoY2xvbmUpO1xuICAgIC8vIEFyY2ggc2lkZSBwaWxsYXJzIGFzIGNvbGxpZGVyc1xuICAgIHJlZ2lzdGVyU3RhdGljQm94KGBhcmNoXyR7aWR4fV9sYCwgYXAueCAtIDIuNiwgMi41LCBhcC56LCAwLjksIDIuNSwgMC44NSk7XG4gICAgcmVnaXN0ZXJTdGF0aWNCb3goYGFyY2hfJHtpZHh9X3JgLCBhcC54ICsgMi42LCAyLjUsIGFwLnosIDAuOSwgMi41LCAwLjg1KTtcbiAgfSk7XG5cbiAgLy8gNS4gVGFjdGljYWwgUnVpbiBXYWxscyAoNiB3YWxscyBhcnJhbmdlZCBzeW1tZXRyaWNhbGx5IG9mZiBjZW50ZXIgc2lnaHRsaW5lIGZvciBjb3ZlcilcbiAgY29uc3Qgd2FsbFBsYWNlbWVudHMgPSBbXG4gICAgeyB4OiAtNi44LCB6OiA1LjUsIHJvdFk6IDAuMjggfSxcbiAgICB7IHg6IDYuOCwgejogNS41LCByb3RZOiAtMC4yOCB9LFxuICAgIHsgeDogLTYuOCwgejogLTUuNSwgcm90WTogLTAuMjggfSxcbiAgICB7IHg6IDYuOCwgejogLTUuNSwgcm90WTogMC4yOCB9LFxuICAgIHsgeDogLTEzLjUsIHo6IDAsIHJvdFk6IE1hdGguUEkgLyAyIH0sXG4gICAgeyB4OiAxMy41LCB6OiAwLCByb3RZOiBNYXRoLlBJIC8gMiB9LFxuICBdO1xuICB3YWxsUGxhY2VtZW50cy5mb3JFYWNoKCh3cCwgaWR4KSA9PiB7XG4gICAgY29uc3QgY2xvbmUgPSB3YWxsR2x0Zi5zY2VuZS5jbG9uZSh0cnVlKTtcbiAgICBjbG9uZS5wb3NpdGlvbi5zZXQod3AueCwgMCwgd3Aueik7XG4gICAgY2xvbmUucm90YXRpb24ueSA9IHdwLnJvdFk7XG4gICAgZ3JvdXAuYWRkKGNsb25lKTtcblxuICAgIGNvbnN0IGlzVmVydGljYWwgPSBNYXRoLmFicyhNYXRoLnNpbih3cC5yb3RZKSkgPiAwLjc7XG4gICAgY29uc3QgaHggPSBpc1ZlcnRpY2FsID8gMC42NSA6IDIuMjU7XG4gICAgY29uc3QgaHogPSBpc1ZlcnRpY2FsID8gMi4yNSA6IDAuNjU7XG4gICAgcmVnaXN0ZXJTdGF0aWNCb3goYHdhbGxfJHtpZHh9YCwgd3AueCwgMS4yNSwgd3AueiwgaHgsIDEuMjUsIGh6KTtcbiAgfSk7XG5cbiAgLy8gNi4gQnJva2VuIEFuY2llbnQgUGlsbGFycyAoOCBwaWxsYXJzIGNyZWF0aW5nIG1pZC1yYW5nZSBjb3ZlciBhbmQgc2lsaG91ZXR0ZXMpXG4gIGNvbnN0IHBpbGxhclBsYWNlbWVudHMgPSBbXG4gICAgeyB4OiAtNC40LCB6OiAtMC41LCBzY2FsZTogMS4wLCByb3Q6IDAuNCB9LFxuICAgIHsgeDogNC40LCB6OiAwLjUsIHNjYWxlOiAwLjk1LCByb3Q6IDIuMSB9LFxuICAgIHsgeDogLTEwLjgsIHo6IDExLjIsIHNjYWxlOiAxLjE1LCByb3Q6IDEuMiB9LFxuICAgIHsgeDogMTAuOCwgejogMTEuMiwgc2NhbGU6IDEuMSwgcm90OiAzLjQgfSxcbiAgICB7IHg6IC0xMC44LCB6OiAtMTEuMiwgc2NhbGU6IDEuMTIsIHJvdDogMi42IH0sXG4gICAgeyB4OiAxMC44LCB6OiAtMTEuMiwgc2NhbGU6IDEuMTgsIHJvdDogMC44IH0sXG4gICAgeyB4OiAtMTguMCwgejogNi41LCBzY2FsZTogMS4yNSwgcm90OiAxLjcgfSxcbiAgICB7IHg6IDE4LjAsIHo6IC02LjUsIHNjYWxlOiAxLjI1LCByb3Q6IDQuMSB9LFxuICBdO1xuICBwaWxsYXJQbGFjZW1lbnRzLmZvckVhY2goKHBwLCBpZHgpID0+IHtcbiAgICBjb25zdCBjbG9uZSA9IHBpbGxhckdsdGYuc2NlbmUuY2xvbmUodHJ1ZSk7XG4gICAgY2xvbmUucG9zaXRpb24uc2V0KHBwLngsIDAsIHBwLnopO1xuICAgIGNsb25lLnNjYWxlLnNldFNjYWxhcihwcC5zY2FsZSk7XG4gICAgY2xvbmUucm90YXRpb24ueSA9IHBwLnJvdDtcbiAgICBncm91cC5hZGQoY2xvbmUpO1xuICAgIGNvbnN0IHIgPSAwLjgyICogcHAuc2NhbGU7XG4gICAgcmVnaXN0ZXJTdGF0aWNCb3goYHBpbGxhcl8ke2lkeH1gLCBwcC54LCAyLjIgKiBwcC5zY2FsZSwgcHAueiwgciwgMi4yICogcHAuc2NhbGUsIHIpO1xuICB9KTtcblxuICAvLyA3LiBQZXJpbWV0ZXIgTG93IFJ1aW4gU3RvbmUgUmltICYgRmxpY2tlcmluZyBFbGVtZW50YWwgQnJhemllcnNcbiAgY29uc3QgYnJhemllck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDNiMzUzMiwgcm91Z2huZXNzOiAwLjg1LCBmbGF0U2hhZGluZzogdHJ1ZSB9KTtcbiAgY29uc3QgZmxhbWVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhmZjliM2QgfSk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgY29uc3QgYW5nID0gKGkgLyA4KSAqIE1hdGguUEkgKiAyICsgTWF0aC5QSSAvIDg7XG4gICAgY29uc3QgYnggPSBNYXRoLmNvcyhhbmcpICogKHJhZGl1cyAtIDEuNCk7XG4gICAgY29uc3QgYnogPSBNYXRoLnNpbihhbmcpICogKHJhZGl1cyAtIDEuNCk7XG4gICAgY29uc3Qgc3RhbmQgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjU1LCAwLjcyLCAxLjMsIDYpLCBicmF6aWVyTWF0KTtcbiAgICBzdGFuZC5wb3NpdGlvbi5zZXQoYngsIDAuNjUsIGJ6KTtcbiAgICBzdGFuZC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBzdGFuZC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICBncm91cC5hZGQoc3RhbmQpO1xuXG4gICAgY29uc3QgZmxhbWUgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuNDIsIDApLCBmbGFtZU1hdCk7XG4gICAgZmxhbWUucG9zaXRpb24uc2V0KGJ4LCAxLjU4LCBieik7XG4gICAgZ3JvdXAuYWRkKGZsYW1lKTtcbiAgICBicmF6aWVyRmxhbWVzLnB1c2goZmxhbWUpO1xuICB9XG5cbiAgc2NlbmUuYWRkKGdyb3VwKTtcbiAgcmV0dXJuIHsgZ3JvdXAsIG9ic3RhY2xlcywgcmFkaXVzLCBzdG9uZU1hdGVyaWFsLCBicmF6aWVyRmxhbWVzIH07XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgRWxlbWVudFR5cGUsIEZpZ2h0ZXJTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgRUxFTUVOVF9DT0xPUlMgfSBmcm9tICcuL3NlYWxzJztcblxuZXhwb3J0IGludGVyZmFjZSBGaWdodGVyVmlzdWFsIHtcbiAgcm9vdDogVEhSRUUuR3JvdXA7XG4gIG1vZGVsOiBUSFJFRS5PYmplY3QzRDtcbiAgaGlwczogVEhSRUUuT2JqZWN0M0QgfCBudWxsO1xuICB0b3JzbzogVEhSRUUuT2JqZWN0M0QgfCBudWxsO1xuICBoZWFkOiBUSFJFRS5PYmplY3QzRCB8IG51bGw7XG4gIGFybUw6IFRIUkVFLk9iamVjdDNEIHwgbnVsbDtcbiAgYXJtUjogVEhSRUUuT2JqZWN0M0QgfCBudWxsO1xuICBsZWdMOiBUSFJFRS5PYmplY3QzRCB8IG51bGw7XG4gIGxlZ1I6IFRIUkVFLk9iamVjdDNEIHwgbnVsbDtcbiAgY2FwZTogVEhSRUUuT2JqZWN0M0QgfCBudWxsO1xuICBzZWFsUmluZzogVEhSRUUuTWVzaDtcbiAgc2hpZWxkRG9tZTogVEhSRUUuTWVzaDtcbiAgc2xvd1Jpbmc6IFRIUkVFLk1lc2g7XG4gIGhwQmFyQmc6IFRIUkVFLk1lc2ggfCBudWxsO1xuICBocEJhckZpbGw6IFRIUkVFLk1lc2ggfCBudWxsO1xuICBhbmltVGltZTogbnVtYmVyO1xuICBzZWFsRmxhc2hUaW1lcjogbnVtYmVyO1xuICByb2JlTWF0ZXJpYWxzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdO1xufVxuXG5sZXQgY2FjaGVkTW9ua0dsdGY6IFRIUkVFLkdyb3VwIHwgbnVsbCA9IG51bGw7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwcmVsb2FkTW9ua01vZGVsKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoY2FjaGVkTW9ua0dsdGYpIHJldHVybjtcbiAgY29uc3QgbG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgY29uc3QgZ2x0ZiA9IGF3YWl0IGxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMvbW9ua193YXJyaW9yLmdsYicpO1xuICBjYWNoZWRNb25rR2x0ZiA9IGdsdGYuc2NlbmU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVGaWdodGVyVmlzdWFsKFxuICBzY2VuZTogVEhSRUUuU2NlbmUsXG4gIGlzTG9jYWw6IGJvb2xlYW5cbik6IEZpZ2h0ZXJWaXN1YWwge1xuICBjb25zdCByb290ID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIGNvbnN0IG1vZGVsID0gY2FjaGVkTW9ua0dsdGYgPyBjYWNoZWRNb25rR2x0Zi5jbG9uZSh0cnVlKSA6IG5ldyBUSFJFRS5Hcm91cCgpO1xuXG4gIC8vIE5vcm1hbGl6ZSBib3R0b20gdG8geSA9IDBcbiAgY29uc3QgYm94ID0gbmV3IFRIUkVFLkJveDMoKS5zZXRGcm9tT2JqZWN0KG1vZGVsKTtcbiAgaWYgKCFib3guaXNFbXB0eSgpKSB7XG4gICAgbW9kZWwucG9zaXRpb24ueSAtPSBib3gubWluLnk7XG4gIH1cblxuICBjb25zdCByb2JlTWF0ZXJpYWxzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG5cbiAgLy8gQXBwbHkgY3Jpc3AgZGlzdGluY3QgZmFjdGlvbiBwYWxldHRlcyB3aGlsZSBrZWVwaW5nIEdMQiBtZXNoICYgc2hhZGluZyBpbnRhY3RcbiAgY29uc3QgcHJpbWFyeUNvbG9yID0gaXNMb2NhbCA/IDB4MjY0YjhhIDogMHg4ZjI0MmM7IC8vIEluZGlnbyB2cyBDcmltc29uXG4gIGNvbnN0IHRyaW1Db2xvciA9IGlzTG9jYWwgPyAweGUwYjY1YyA6IDB4Yzk5YzUyOyAgICAvLyBXYXJtIEdvbGRcbiAgY29uc3Qgc2FzaENvbG9yID0gaXNMb2NhbCA/IDB4ZjI3ZDI5IDogMHgyYTFlMmU7ICAgIC8vIFNhZmZyb24gdnMgT2JzaWRpYW5cbiAgY29uc3QgZW1ibGVtQ29sb3IgPSBpc0xvY2FsID8gMHgzOGJkZjggOiAweGY5NzMxNjtcblxuICBtb2RlbC50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICBpZiAoKGNoaWxkIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgY29uc3QgbWVzaCA9IGNoaWxkIGFzIFRIUkVFLk1lc2g7XG4gICAgICBtZXNoLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIGNvbnN0IG9yaWcgPSBtZXNoLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgaWYgKG9yaWcgJiYgb3JpZy5pc01lc2hTdGFuZGFyZE1hdGVyaWFsKSB7XG4gICAgICAgIGNvbnN0IGNsb25lZCA9IG9yaWcuY2xvbmUoKTtcbiAgICAgICAgaWYgKG9yaWcubmFtZSA9PT0gJ1JvYmVQcmltYXJ5Jykge1xuICAgICAgICAgIGNsb25lZC5jb2xvci5zZXRIZXgocHJpbWFyeUNvbG9yKTtcbiAgICAgICAgfSBlbHNlIGlmIChvcmlnLm5hbWUgPT09ICdSb2JlVHJpbScpIHtcbiAgICAgICAgICBjbG9uZWQuY29sb3Iuc2V0SGV4KHRyaW1Db2xvcik7XG4gICAgICAgIH0gZWxzZSBpZiAob3JpZy5uYW1lID09PSAnU2FzaEFjY2VudCcpIHtcbiAgICAgICAgICBjbG9uZWQuY29sb3Iuc2V0SGV4KHNhc2hDb2xvcik7XG4gICAgICAgIH0gZWxzZSBpZiAob3JpZy5uYW1lID09PSAnU3Bpcml0U2VhbCcpIHtcbiAgICAgICAgICBjbG9uZWQuY29sb3Iuc2V0SGV4KGVtYmxlbUNvbG9yKTtcbiAgICAgICAgICBjbG9uZWQuZW1pc3NpdmUuc2V0SGV4KGVtYmxlbUNvbG9yKTtcbiAgICAgICAgICBjbG9uZWQuZW1pc3NpdmVJbnRlbnNpdHkgPSAxLjY7XG4gICAgICAgIH1cbiAgICAgICAgbWVzaC5tYXRlcmlhbCA9IGNsb25lZDtcbiAgICAgICAgcm9iZU1hdGVyaWFscy5wdXNoKGNsb25lZCk7XG4gICAgICB9XG4gICAgfVxuICB9KTtcblxuICByb290LmFkZChtb2RlbCk7XG5cbiAgLy8gRmxvYXRpbmcgZ2xvd2luZyBoYW5kLXNlYWwgcmluZyBpbiBmcm9udCBvZiBoYW5kc1xuICBjb25zdCBzZWFsUmluZyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgIG5ldyBUSFJFRS5Ub3J1c0dlb21ldHJ5KDAuMzYsIDAuMDMyLCA2LCAxOCksXG4gICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGY4ZDQ4MyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMCxcbiAgICB9KVxuICApO1xuICBzZWFsUmluZy5wb3NpdGlvbi5zZXQoMCwgMS4yNSwgMC41NSk7XG4gIHJvb3QuYWRkKHNlYWxSaW5nKTtcblxuICAvLyBEZWZlbnNpdmUgTXVybyBQXHUwMEU5dHJlbyAvIFNwaXJpdCBzaGllbGQgZG9tZVxuICBjb25zdCBzaGllbGREb21lID0gbmV3IFRIUkVFLk1lc2goXG4gICAgbmV3IFRIUkVFLkljb3NhaGVkcm9uR2VvbWV0cnkoMS4xOCwgMSksXG4gICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGY1OWUwYixcbiAgICAgIGVtaXNzaXZlOiAweGQ5NzcwNixcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjcsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzQsXG4gICAgICB3aXJlZnJhbWU6IHRydWUsXG4gICAgfSlcbiAgKTtcbiAgc2hpZWxkRG9tZS5wb3NpdGlvbi55ID0gMS4wO1xuICBzaGllbGREb21lLnZpc2libGUgPSBmYWxzZTtcbiAgcm9vdC5hZGQoc2hpZWxkRG9tZSk7XG5cbiAgLy8gV2F0ZXIgUHJpc29uIHNsb3cgYXVyYSByaW5nXG4gIGNvbnN0IHNsb3dSaW5nID0gbmV3IFRIUkVFLk1lc2goXG4gICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC45NSwgMC45NSwgMS45LCAxMiwgMSwgdHJ1ZSksXG4gICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDM4YmRmOCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4zMixcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgfSlcbiAgKTtcbiAgc2xvd1JpbmcucG9zaXRpb24ueSA9IDAuOTU7XG4gIHNsb3dSaW5nLnZpc2libGUgPSBmYWxzZTtcbiAgcm9vdC5hZGQoc2xvd1JpbmcpO1xuXG4gIC8vIE92ZXJoZWFkIGRpZWdldGljIEhQIGJhciBmb3Igcml2YWxcbiAgbGV0IGhwQmFyQmc6IFRIUkVFLk1lc2ggfCBudWxsID0gbnVsbDtcbiAgbGV0IGhwQmFyRmlsbDogVEhSRUUuTWVzaCB8IG51bGwgPSBudWxsO1xuICBpZiAoIWlzTG9jYWwpIHtcbiAgICBocEJhckJnID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxLjMsIDAuMTQpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4MTYxMjFhLCBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlIH0pXG4gICAgKTtcbiAgICBocEJhckJnLnBvc2l0aW9uLnNldCgwLCAyLjM4LCAwKTtcbiAgICByb290LmFkZChocEJhckJnKTtcblxuICAgIGhwQmFyRmlsbCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMS4yNCwgMC4wOSksXG4gICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhlZjQ0NDQsIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUgfSlcbiAgICApO1xuICAgIGhwQmFyRmlsbC5wb3NpdGlvbi5zZXQoMCwgMi4zOCwgMC4wMSk7XG4gICAgcm9vdC5hZGQoaHBCYXJGaWxsKTtcbiAgfVxuXG4gIHNjZW5lLmFkZChyb290KTtcblxuICByZXR1cm4ge1xuICAgIHJvb3QsXG4gICAgbW9kZWwsXG4gICAgaGlwczogbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdIaXBzJykgPz8gbnVsbCxcbiAgICB0b3JzbzogbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdUb3JzbycpID8/IG51bGwsXG4gICAgaGVhZDogbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdIZWFkJykgPz8gbnVsbCxcbiAgICBhcm1MOiBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0FybUwnKSA/PyBudWxsLFxuICAgIGFybVI6IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnQXJtUicpID8/IG51bGwsXG4gICAgbGVnTDogbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdMZWdMJykgPz8gbnVsbCxcbiAgICBsZWdSOiBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0xlZ1InKSA/PyBudWxsLFxuICAgIGNhcGU6IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnQ2FwZScpID8/IG51bGwsXG4gICAgc2VhbFJpbmcsXG4gICAgc2hpZWxkRG9tZSxcbiAgICBzbG93UmluZyxcbiAgICBocEJhckJnLFxuICAgIGhwQmFyRmlsbCxcbiAgICBhbmltVGltZTogMCxcbiAgICBzZWFsRmxhc2hUaW1lcjogMCxcbiAgICByb2JlTWF0ZXJpYWxzLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdHJpZ2dlclNlYWxQb3NlVmlzdWFsKHZpczogRmlnaHRlclZpc3VhbCwgY29sb3JIZXg6IHN0cmluZyk6IHZvaWQge1xuICB2aXMuc2VhbEZsYXNoVGltZXIgPSAwLjM1O1xuICBjb25zdCBtYXQgPSB2aXMuc2VhbFJpbmcubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIG1hdC5jb2xvci5zZXQoY29sb3JIZXgpO1xuICBtYXQub3BhY2l0eSA9IDAuOTI7XG4gIHZpcy5zZWFsUmluZy5zY2FsZS5zZXRTY2FsYXIoMC42NSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1cGRhdGVGaWdodGVyVmlzdWFsKFxuICB2aXM6IEZpZ2h0ZXJWaXN1YWwsXG4gIHN0YXRlOiBGaWdodGVyU3RhdGUsXG4gIGNhbWVyYTogVEhSRUUuQ2FtZXJhLFxuICBkdDogbnVtYmVyXG4pOiB2b2lkIHtcbiAgdmlzLnJvb3QucG9zaXRpb24uc2V0KHN0YXRlLnBvcy54LCBzdGF0ZS5wb3MueSwgc3RhdGUucG9zLnopO1xuICB2aXMucm9vdC5yb3RhdGlvbi55ID0gc3RhdGUueWF3O1xuXG4gIGNvbnN0IGhTcGVlZCA9IE1hdGguaHlwb3Qoc3RhdGUudmVsLngsIHN0YXRlLnZlbC56KTtcbiAgdmlzLmFuaW1UaW1lICs9IGR0ICogKGhTcGVlZCA+IDAuNiA/IDkuNSA6IDIuNik7XG5cbiAgLy8gQXJ0aWN1bGF0ZWQgcHJvY2VkdXJhbCBtYXJ0aWFsLWFydHMgbW90aW9uXG4gIGNvbnN0IHN0cmlkZSA9IGhTcGVlZCA+IDAuNiAmJiBzdGF0ZS5ncm91bmRlZCA/IE1hdGguc2luKHZpcy5hbmltVGltZSkgKiAwLjY4IDogMDtcbiAgY29uc3QgaWRsZUJvYiA9IE1hdGguc2luKHZpcy5hbmltVGltZSAqIDAuOSkgKiAwLjAzO1xuXG4gIGlmICh2aXMuaGlwcykge1xuICAgIHZpcy5oaXBzLnBvc2l0aW9uLnkgPSAwLjkgKyAoc3RhdGUuYWxpdmUgPyBpZGxlQm9iIDogLTAuNDUpO1xuICB9XG4gIGlmICh2aXMubGVnTCAmJiB2aXMubGVnUikge1xuICAgIGlmICghc3RhdGUuZ3JvdW5kZWQpIHtcbiAgICAgIHZpcy5sZWdMLnJvdGF0aW9uLnggPSAtMC40NTtcbiAgICAgIHZpcy5sZWdSLnJvdGF0aW9uLnggPSAwLjMyO1xuICAgIH0gZWxzZSB7XG4gICAgICB2aXMubGVnTC5yb3RhdGlvbi54ID0gc3RyaWRlO1xuICAgICAgdmlzLmxlZ1Iucm90YXRpb24ueCA9IC1zdHJpZGU7XG4gICAgfVxuICB9XG4gIGlmICh2aXMudG9yc28pIHtcbiAgICBjb25zdCBsZWFuID0gc3RhdGUuZGFzaFRpbWVyID4gMCA/IDAuNDIgOiBoU3BlZWQgPiAwLjYgPyAwLjE0IDogMC4wMztcbiAgICB2aXMudG9yc28ucm90YXRpb24ueCA9IHN0YXRlLmFsaXZlID8gbGVhbiA6IDAuNTU7XG4gIH1cbiAgaWYgKHZpcy5jYXBlKSB7XG4gICAgdmlzLmNhcGUucm90YXRpb24ueCA9IC0oMC4xMiArIE1hdGgubWluKGhTcGVlZCAqIDAuMDYsIDAuNTUpICsgTWF0aC5zaW4odmlzLmFuaW1UaW1lICogMS4zKSAqIDAuMDgpO1xuICB9XG5cbiAgLy8gQXJtczogd2VhdmUgaGFuZCBzZWFscywgY2FzdCB0aHJ1c3QsIG9yIGFnaWxlIHNwcmludCBzd2luZ1xuICBpZiAodmlzLmFybUwgJiYgdmlzLmFybVIpIHtcbiAgICBpZiAoc3RhdGUuY2FzdEFuaW1UaW1lciA+IDApIHtcbiAgICAgIC8vIFRocnVzdCBwYWxtcyBmb3J3YXJkIG9uIHRlY2huaXF1ZSBjYXN0XG4gICAgICB2aXMuYXJtTC5yb3RhdGlvbi54ID0gLTEuNDU7XG4gICAgICB2aXMuYXJtUi5yb3RhdGlvbi54ID0gLTEuNDU7XG4gICAgICB2aXMuYXJtTC5yb3RhdGlvbi56ID0gLTAuMjI7XG4gICAgICB2aXMuYXJtUi5yb3RhdGlvbi56ID0gMC4yMjtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNlYWxRdWV1ZS5sZW5ndGggPiAwIHx8IHZpcy5zZWFsRmxhc2hUaW1lciA+IDApIHtcbiAgICAgIC8vIENyaXNwIGhhbmQtc2VhbCB3ZWF2aW5nIHBvc2UgaW4gZnJvbnQgb2YgY2hlc3RcbiAgICAgIGNvbnN0IHNuYXAgPSBNYXRoLnNpbih2aXMuc2VhbEZsYXNoVGltZXIgKiAyNCkgKiAwLjI1O1xuICAgICAgdmlzLmFybUwucm90YXRpb24ueCA9IC0wLjk1ICsgc25hcDtcbiAgICAgIHZpcy5hcm1SLnJvdGF0aW9uLnggPSAtMC45NSAtIHNuYXA7XG4gICAgICB2aXMuYXJtTC5yb3RhdGlvbi56ID0gLTAuNTI7XG4gICAgICB2aXMuYXJtUi5yb3RhdGlvbi56ID0gMC41MjtcbiAgICB9IGVsc2Uge1xuICAgICAgdmlzLmFybUwucm90YXRpb24ueCA9IC1zdHJpZGUgKiAwLjcyICsgMC4xMjtcbiAgICAgIHZpcy5hcm1SLnJvdGF0aW9uLnggPSBzdHJpZGUgKiAwLjcyICsgMC4xMjtcbiAgICAgIHZpcy5hcm1MLnJvdGF0aW9uLnogPSAwLjEyO1xuICAgICAgdmlzLmFybVIucm90YXRpb24ueiA9IC0wLjEyO1xuICAgIH1cbiAgfVxuXG4gIC8vIFNlYWwgcmluZyBwdWxzZSBkZWNheVxuICBpZiAodmlzLnNlYWxGbGFzaFRpbWVyID4gMCkge1xuICAgIHZpcy5zZWFsRmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHZpcy5zZWFsRmxhc2hUaW1lciAtIGR0KTtcbiAgICBjb25zdCBtYXQgPSB2aXMuc2VhbFJpbmcubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gICAgbWF0Lm9wYWNpdHkgPSAodmlzLnNlYWxGbGFzaFRpbWVyIC8gMC4zNSkgKiAwLjk7XG4gICAgdmlzLnNlYWxSaW5nLnJvdGF0aW9uLnogKz0gZHQgKiA3O1xuICAgIHZpcy5zZWFsUmluZy5zY2FsZS5zZXRTY2FsYXIoMS4wICsgKDEgLSB2aXMuc2VhbEZsYXNoVGltZXIgLyAwLjM1KSAqIDAuNSk7XG4gIH0gZWxzZSBpZiAoc3RhdGUuY2FzdEFuaW1UaW1lciA+IDAgJiYgc3RhdGUuY2FzdEVsZW1lbnQpIHtcbiAgICBjb25zdCBtYXQgPSB2aXMuc2VhbFJpbmcubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gICAgbWF0LmNvbG9yLnNldChFTEVNRU5UX0NPTE9SU1tzdGF0ZS5jYXN0RWxlbWVudCBhcyBFbGVtZW50VHlwZV0pO1xuICAgIG1hdC5vcGFjaXR5ID0gMC43NTtcbiAgICB2aXMuc2VhbFJpbmcucm90YXRpb24ueiArPSBkdCAqIDExO1xuICAgIHZpcy5zZWFsUmluZy5zY2FsZS5zZXRTY2FsYXIoMS4zNSk7XG4gIH0gZWxzZSB7XG4gICAgKHZpcy5zZWFsUmluZy5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCkub3BhY2l0eSA9IDA7XG4gIH1cblxuICAvLyBTaGllbGQgJiBzbG93IHZpc3VhbCBhdXJhc1xuICB2aXMuc2hpZWxkRG9tZS52aXNpYmxlID0gc3RhdGUuc2hpZWxkVGltZXIgPiAwO1xuICBpZiAodmlzLnNoaWVsZERvbWUudmlzaWJsZSkge1xuICAgIHZpcy5zaGllbGREb21lLnJvdGF0aW9uLnkgKz0gZHQgKiAxLjg7XG4gIH1cbiAgdmlzLnNsb3dSaW5nLnZpc2libGUgPSBzdGF0ZS5zbG93VGltZXIgPiAwO1xuICBpZiAodmlzLnNsb3dSaW5nLnZpc2libGUpIHtcbiAgICB2aXMuc2xvd1Jpbmcucm90YXRpb24ueSAtPSBkdCAqIDMuNTtcbiAgfVxuXG4gIC8vIEhpdCBmbGFzaCB0aW50XG4gIGNvbnN0IGZsYXNoID0gc3RhdGUuaGl0Rmxhc2ggPiAwID8gMC41NSA6IDA7XG4gIGZvciAoY29uc3QgbSBvZiB2aXMucm9iZU1hdGVyaWFscykge1xuICAgIGlmIChtLm5hbWUgIT09ICdTcGlyaXRTZWFsJykge1xuICAgICAgbS5lbWlzc2l2ZS5zZXRSR0IoZmxhc2gsIGZsYXNoICogMC4yNSwgZmxhc2ggKiAwLjE1KTtcbiAgICB9XG4gIH1cblxuICAvLyBPdmVyaGVhZCBIUCBiYXIgZmFjaW5nIGNhbWVyYVxuICBpZiAodmlzLmhwQmFyQmcgJiYgdmlzLmhwQmFyRmlsbCkge1xuICAgIHZpcy5ocEJhckJnLnF1YXRlcm5pb24uY29weShjYW1lcmEucXVhdGVybmlvbik7XG4gICAgdmlzLmhwQmFyRmlsbC5xdWF0ZXJuaW9uLmNvcHkoY2FtZXJhLnF1YXRlcm5pb24pO1xuICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMC4wMDEsIHN0YXRlLmhwIC8gc3RhdGUubWF4SHApO1xuICAgIHZpcy5ocEJhckZpbGwuc2NhbGUueCA9IHJhdGlvO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgRWxlbWVudFR5cGUsIE9ic3RhY2xlQm94LCBWZWMzIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBFTEVNRU5UX0NPTE9SUyB9IGZyb20gJy4vc2VhbHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEFjdGl2ZVByb2plY3RpbGUge1xuICBpZDogc3RyaW5nO1xuICBvd25lcklkOiBzdHJpbmc7XG4gIHRlY2huaXF1ZUlkOiBzdHJpbmc7XG4gIGVsZW1lbnQ6IEVsZW1lbnRUeXBlO1xuICBwb3M6IFRIUkVFLlZlY3RvcjM7XG4gIHZlbDogVEhSRUUuVmVjdG9yMztcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGRhbWFnZTogbnVtYmVyO1xuICBrbm9ja2JhY2s6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtZXNoOiBUSFJFRS5Hcm91cDtcbiAgaXNVbHRpbWF0ZTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBY3RpdmVCYXJyaWVyIHtcbiAgaWQ6IHN0cmluZztcbiAgb3duZXJJZDogc3RyaW5nO1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICBvYnN0YWNsZTogT2JzdGFjbGVCb3g7XG4gIGxpZmU6IG51bWJlcjtcbiAgdGFyZ2V0WTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEFjdGl2ZUFyZWFFZmZlY3Qge1xuICBpZDogc3RyaW5nO1xuICBvd25lcklkOiBzdHJpbmc7XG4gIHRlY2huaXF1ZUlkOiBzdHJpbmc7XG4gIGVsZW1lbnQ6IEVsZW1lbnRUeXBlO1xuICBwb3M6IFRIUkVFLlZlY3RvcjM7XG4gIHJhZGl1czogbnVtYmVyO1xuICBkYW1hZ2U6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGFwcGxpZWRIaXQ6IGJvb2xlYW47XG4gIG1lc2g6IFRIUkVFLkdyb3VwO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICB2ZWw6IFRIUkVFLlZlY3RvcjM7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzY2FsZTogbnVtYmVyO1xuICBncmF2aXR5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBWZnhNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVHZW86IFRIUkVFLkJ1ZmZlckdlb21ldHJ5O1xuICBwdWJsaWMgcHJvamVjdGlsZXM6IEFjdGl2ZVByb2plY3RpbGVbXSA9IFtdO1xuICBwdWJsaWMgYmFycmllcnM6IEFjdGl2ZUJhcnJpZXJbXSA9IFtdO1xuICBwdWJsaWMgYXJlYXM6IEFjdGl2ZUFyZWFFZmZlY3RbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBUSFJFRS5TY2VuZSkge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLnBhcnRpY2xlR2VvID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjE2LCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkJ1cnN0KFxuICAgIHBvczogVmVjMyxcbiAgICBjb2xvckhleDogc3RyaW5nLFxuICAgIGNvdW50OiBudW1iZXIsXG4gICAgc3BlZWQgPSA2LFxuICAgIHNjYWxlID0gMS4wLFxuICAgIGdyYXZpdHkgPSA2XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9yID0gbmV3IFRIUkVFLkNvbG9yKGNvbG9ySGV4KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGlmICh0aGlzLnBhcnRpY2xlcy5sZW5ndGggPiAxODApIGJyZWFrO1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjk1LFxuICAgICAgfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5wYXJ0aWNsZUdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uc2V0KFxuICAgICAgICBwb3MueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNCxcbiAgICAgICAgcG9zLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQsXG4gICAgICAgIHBvcy56ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40XG4gICAgICApO1xuICAgICAgbWVzaC5zY2FsZS5zZXRTY2FsYXIoc2NhbGUgKiAoMC42ICsgTWF0aC5yYW5kb20oKSAqIDAuOCkpO1xuICAgICAgY29uc3QgdGhldGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBwaGkgPSAoTWF0aC5yYW5kb20oKSAtIDAuMjUpICogTWF0aC5QSTtcbiAgICAgIGNvbnN0IHNwZCA9IHNwZWVkICogKDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC43NSk7XG4gICAgICBjb25zdCB2ZWwgPSBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgICAgTWF0aC5jb3ModGhldGEpICogTWF0aC5jb3MocGhpKSAqIHNwZCxcbiAgICAgICAgTWF0aC5hYnMoTWF0aC5zaW4ocGhpKSkgKiBzcGQgKyAxLjUsXG4gICAgICAgIE1hdGguc2luKHRoZXRhKSAqIE1hdGguY29zKHBoaSkgKiBzcGRcbiAgICAgICk7XG4gICAgICB0aGlzLnNjZW5lLmFkZChtZXNoKTtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjMyICsgTWF0aC5yYW5kb20oKSAqIDAuMzY7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHsgbWVzaCwgdmVsLCBsaWZlOiBtYXhMaWZlLCBtYXhMaWZlLCBzY2FsZSwgZ3Jhdml0eSB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3Bhd25Qcm9qZWN0aWxlKFxuICAgIG93bmVySWQ6IHN0cmluZyxcbiAgICB0ZWNobmlxdWVJZDogc3RyaW5nLFxuICAgIGVsZW1lbnQ6IEVsZW1lbnRUeXBlLFxuICAgIG9yaWdpbjogVmVjMyxcbiAgICBkaXI6IFZlYzMsXG4gICAgc3BlZWQ6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBkYW1hZ2U6IG51bWJlcixcbiAgICBrbm9ja2JhY2s6IG51bWJlcixcbiAgICBpc1VsdGltYXRlOiBib29sZWFuXG4gICk6IEFjdGl2ZVByb2plY3RpbGUge1xuICAgIGNvbnN0IGdycCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGNvbnN0IGNvbCA9IG5ldyBUSFJFRS5Db2xvcihFTEVNRU5UX0NPTE9SU1tlbGVtZW50XSk7XG5cbiAgICBpZiAodGVjaG5pcXVlSWQgPT09ICdib2xhX2lnbmVhJykge1xuICAgICAgY29uc3QgY29yZSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeShyYWRpdXMsIDApLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmYwYjMgfSlcbiAgICAgICk7XG4gICAgICBjb25zdCBzaGVsbCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeShyYWRpdXMgKiAxLjM1LCAwKSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4Zjk3MzE2LCB0cmFuc3BhcmVudDogdHJ1ZSwgb3BhY2l0eTogMC42NSwgd2lyZWZyYW1lOiB0cnVlIH0pXG4gICAgICApO1xuICAgICAgZ3JwLmFkZChjb3JlLCBzaGVsbCk7XG4gICAgfSBlbHNlIGlmICh0ZWNobmlxdWVJZCA9PT0gJ29uZGFfY29ydGFudGUnKSB7XG4gICAgICBjb25zdCBjcmVzY2VudCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShyYWRpdXMgKiAxLjIsIDAuMTgsIDUsIDEyLCBNYXRoLlBJKSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4MzhiZGY4IH0pXG4gICAgICApO1xuICAgICAgY3Jlc2NlbnQucm90YXRpb24ueCA9IE1hdGguUEkgLyAyO1xuICAgICAgY3Jlc2NlbnQucm90YXRpb24ueiA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGdycC5hZGQoY3Jlc2NlbnQpO1xuICAgIH0gZWxzZSBpZiAodGVjaG5pcXVlSWQgPT09ICd0aWZvbl9jb3J0YW50ZScpIHtcbiAgICAgIGNvbnN0IGZ1bm5lbCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KHJhZGl1cyAqIDEuMTUsIDMuNiwgOCwgMSwgdHJ1ZSksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgICAgY29sb3I6IDB4NjdlOGY5LFxuICAgICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICAgIG9wYWNpdHk6IDAuNjUsXG4gICAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgICB3aXJlZnJhbWU6IHRydWUsXG4gICAgICAgIH0pXG4gICAgICApO1xuICAgICAgZnVubmVsLnJvdGF0aW9uLnggPSBNYXRoLlBJO1xuICAgICAgZnVubmVsLnBvc2l0aW9uLnkgPSAwLjY7XG4gICAgICBjb25zdCBpbm5lciA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeShyYWRpdXMgKiAwLjQ1LCByYWRpdXMgKiAwLjg1LCAzLjIsIDcsIDEsIHRydWUpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhlMGYyZmUsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjQ1LCBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlIH0pXG4gICAgICApO1xuICAgICAgaW5uZXIucG9zaXRpb24ueSA9IDAuNjtcbiAgICAgIGdycC5hZGQoZnVubmVsLCBpbm5lcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG9yYiA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KHJhZGl1cywgMCksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiBjb2wgfSlcbiAgICAgICk7XG4gICAgICBncnAuYWRkKG9yYik7XG4gICAgfVxuXG4gICAgZ3JwLnBvc2l0aW9uLnNldChvcmlnaW4ueCwgb3JpZ2luLnksIG9yaWdpbi56KTtcbiAgICBjb25zdCB5YXcgPSBNYXRoLmF0YW4yKGRpci54LCBkaXIueik7XG4gICAgZ3JwLnJvdGF0aW9uLnkgPSB5YXc7XG4gICAgdGhpcy5zY2VuZS5hZGQoZ3JwKTtcblxuICAgIGNvbnN0IHByb2o6IEFjdGl2ZVByb2plY3RpbGUgPSB7XG4gICAgICBpZDogYCR7b3duZXJJZH1fJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCl9YCxcbiAgICAgIG93bmVySWQsXG4gICAgICB0ZWNobmlxdWVJZCxcbiAgICAgIGVsZW1lbnQsXG4gICAgICBwb3M6IG5ldyBUSFJFRS5WZWN0b3IzKG9yaWdpbi54LCBvcmlnaW4ueSwgb3JpZ2luLnopLFxuICAgICAgdmVsOiBuZXcgVEhSRUUuVmVjdG9yMyhkaXIueCAqIHNwZWVkLCBkaXIueSAqIHNwZWVkLCBkaXIueiAqIHNwZWVkKSxcbiAgICAgIHJhZGl1cyxcbiAgICAgIGRhbWFnZSxcbiAgICAgIGtub2NrYmFjayxcbiAgICAgIGxpZmU6IGlzVWx0aW1hdGUgPyAzLjIgOiAyLjEsXG4gICAgICBtZXNoOiBncnAsXG4gICAgICBpc1VsdGltYXRlLFxuICAgIH07XG4gICAgdGhpcy5wcm9qZWN0aWxlcy5wdXNoKHByb2opO1xuICAgIHJldHVybiBwcm9qO1xuICB9XG5cbiAgcHVibGljIHNwYXduU3RvbmVXYWxsKFxuICAgIG93bmVySWQ6IHN0cmluZyxcbiAgICBwb3M6IFZlYzMsXG4gICAgeWF3OiBudW1iZXIsXG4gICAgc3RvbmVNYXRlcmlhbDogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxcbiAgKTogQWN0aXZlQmFycmllciB7XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDMuNCwgMi4zLCAwLjc1KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBzdG9uZU1hdGVyaWFsKTtcbiAgICBtZXNoLnBvc2l0aW9uLnNldChwb3MueCwgLTEuMiwgcG9zLnopO1xuICAgIG1lc2gucm90YXRpb24ueSA9IHlhdztcbiAgICBtZXNoLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG5cbiAgICBjb25zdCBpc1pBbGlnbmVkID0gTWF0aC5hYnMoTWF0aC5zaW4oeWF3KSkgPiAwLjc7XG4gICAgY29uc3QgaHggPSBpc1pBbGlnbmVkID8gMC41NSA6IDEuNzU7XG4gICAgY29uc3QgaHogPSBpc1pBbGlnbmVkID8gMS43NSA6IDAuNTU7XG4gICAgY29uc3Qgb2JzdGFjbGU6IE9ic3RhY2xlQm94ID0ge1xuICAgICAgaWQ6IGBtdXJvXyR7b3duZXJJZH1fJHtEYXRlLm5vdygpfWAsXG4gICAgICBtaW5YOiBwb3MueCAtIGh4LFxuICAgICAgbWF4WDogcG9zLnggKyBoeCxcbiAgICAgIG1pblk6IDAsXG4gICAgICBtYXhZOiAyLjM1LFxuICAgICAgbWluWjogcG9zLnogLSBoeixcbiAgICAgIG1heFo6IHBvcy56ICsgaHosXG4gICAgICB0ZW1wb3Jhcnk6IHRydWUsXG4gICAgfTtcblxuICAgIGNvbnN0IGJhcnJpZXI6IEFjdGl2ZUJhcnJpZXIgPSB7XG4gICAgICBpZDogb2JzdGFjbGUuaWQsXG4gICAgICBvd25lcklkLFxuICAgICAgbWVzaCxcbiAgICAgIG9ic3RhY2xlLFxuICAgICAgbGlmZTogNi4wLFxuICAgICAgdGFyZ2V0WTogMS4xNSxcbiAgICB9O1xuICAgIHRoaXMuYmFycmllcnMucHVzaChiYXJyaWVyKTtcbiAgICB0aGlzLnNwYXduQnVyc3QoeyB4OiBwb3MueCwgeTogMC40LCB6OiBwb3MueiB9LCAnI2Q5NzcwNicsIDE0LCA1LCAxLjMsIDkpO1xuICAgIHJldHVybiBiYXJyaWVyO1xuICB9XG5cbiAgcHVibGljIHNwYXduQXJlYUVmZmVjdChcbiAgICBvd25lcklkOiBzdHJpbmcsXG4gICAgdGVjaG5pcXVlSWQ6IHN0cmluZyxcbiAgICBlbGVtZW50OiBFbGVtZW50VHlwZSxcbiAgICBwb3M6IFZlYzMsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgZGFtYWdlOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlclxuICApOiBBY3RpdmVBcmVhRWZmZWN0IHtcbiAgICBjb25zdCBncnAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBncnAucG9zaXRpb24uc2V0KHBvcy54LCAwLjA1LCBwb3Mueik7XG5cbiAgICBpZiAodGVjaG5pcXVlSWQgPT09ICd0b3JtZW50YV9mdWVnbycpIHtcbiAgICAgIGNvbnN0IHBpbGxhciA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeShyYWRpdXMgKiAwLjc1LCByYWRpdXMgKiAwLjk1LCA3LjUsIDEwLCAxLCB0cnVlKSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgICBjb2xvcjogMHhmOTczMTYsXG4gICAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgICAgb3BhY2l0eTogMC41OCxcbiAgICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICB9KVxuICAgICAgKTtcbiAgICAgIHBpbGxhci5wb3NpdGlvbi55ID0gMy43NTtcbiAgICAgIGNvbnN0IGNvcmUgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkocmFkaXVzICogMC4zNSwgcmFkaXVzICogMC40OCwgNy44LCA4LCAxLCB0cnVlKSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgICBjb2xvcjogMHhmZWYwOGEsXG4gICAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgICAgb3BhY2l0eTogMC43NSxcbiAgICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICB9KVxuICAgICAgKTtcbiAgICAgIGNvcmUucG9zaXRpb24ueSA9IDMuOTtcbiAgICAgIGNvbnN0IHJpbmcgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLlJpbmdHZW9tZXRyeShyYWRpdXMgKiAwLjcsIHJhZGl1cywgMjApLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhlZjQ0NDQsIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjg1IH0pXG4gICAgICApO1xuICAgICAgcmluZy5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgICAgZ3JwLmFkZChwaWxsYXIsIGNvcmUsIHJpbmcpO1xuICAgIH0gZWxzZSBpZiAodGVjaG5pcXVlSWQgPT09ICdwcmlzaW9uX2FjdWF0aWNhJykge1xuICAgICAgY29uc3QgZG9tZSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkocmFkaXVzICogMC44NSwgMTIsIDgpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiAweDBlYTVlOSxcbiAgICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBvcGFjaXR5OiAwLjQ1LFxuICAgICAgICAgIHdpcmVmcmFtZTogdHJ1ZSxcbiAgICAgICAgfSlcbiAgICAgICk7XG4gICAgICBkb21lLnBvc2l0aW9uLnkgPSAxLjQ7XG4gICAgICBjb25zdCB2b3J0ZXggPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkocmFkaXVzICogMC44NSwgMC4xOCwgNiwgMTYpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHg3ZGQzZmMgfSlcbiAgICAgICk7XG4gICAgICB2b3J0ZXgucm90YXRpb24ueCA9IE1hdGguUEkgLyAyO1xuICAgICAgdm9ydGV4LnBvc2l0aW9uLnkgPSAxLjA7XG4gICAgICBncnAuYWRkKGRvbWUsIHZvcnRleCk7XG4gICAgfSBlbHNlIGlmICh0ZWNobmlxdWVJZCA9PT0gJ3RlcnJlbW90b19ydWluYXMnKSB7XG4gICAgICBjb25zdCBzcGlrZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGExNjIwNywgcm91Z2huZXNzOiAwLjksIGZsYXRTaGFkaW5nOiB0cnVlIH0pO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gKGkgLyA4KSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBzcGlrZSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMC41NSwgMi44LCA1KSwgc3Bpa2VNYXQpO1xuICAgICAgICBzcGlrZS5wb3NpdGlvbi5zZXQoTWF0aC5jb3MoYW5nKSAqIHJhZGl1cyAqIDAuNjgsIDEuMSwgTWF0aC5zaW4oYW5nKSAqIHJhZGl1cyAqIDAuNjgpO1xuICAgICAgICBzcGlrZS5yb3RhdGlvbi56ID0gLU1hdGguY29zKGFuZykgKiAwLjI1O1xuICAgICAgICBzcGlrZS5yb3RhdGlvbi54ID0gTWF0aC5zaW4oYW5nKSAqIDAuMjU7XG4gICAgICAgIGdycC5hZGQoc3Bpa2UpO1xuICAgICAgfVxuICAgICAgY29uc3QgcmluZyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KHJhZGl1cyAqIDAuOCwgcmFkaXVzLCAyMCksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweGY1OWUwYiwgc2lkZTogVEhSRUUuRG91YmxlU2lkZSwgdHJhbnNwYXJlbnQ6IHRydWUsIG9wYWNpdHk6IDAuNzUgfSlcbiAgICAgICk7XG4gICAgICByaW5nLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICBncnAuYWRkKHJpbmcpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBBaXIgZ3VzdCBzaG9ja3dhdmUgcmluZ1xuICAgICAgY29uc3QgcmluZyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShyYWRpdXMgKiAwLjcsIDAuMTYsIDYsIDE4KSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4YTVmM2ZjLCB0cmFuc3BhcmVudDogdHJ1ZSwgb3BhY2l0eTogMC44NSB9KVxuICAgICAgKTtcbiAgICAgIHJpbmcucm90YXRpb24ueCA9IE1hdGguUEkgLyAyO1xuICAgICAgcmluZy5wb3NpdGlvbi55ID0gMS4wO1xuICAgICAgZ3JwLmFkZChyaW5nKTtcbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLmFkZChncnApO1xuICAgIGNvbnN0IGZ4OiBBY3RpdmVBcmVhRWZmZWN0ID0ge1xuICAgICAgaWQ6IGAke293bmVySWR9X2FyZWFfJHtEYXRlLm5vdygpfV8ke01hdGgucmFuZG9tKCl9YCxcbiAgICAgIG93bmVySWQsXG4gICAgICB0ZWNobmlxdWVJZCxcbiAgICAgIGVsZW1lbnQsXG4gICAgICBwb3M6IG5ldyBUSFJFRS5WZWN0b3IzKHBvcy54LCBwb3MueSwgcG9zLnopLFxuICAgICAgcmFkaXVzLFxuICAgICAgZGFtYWdlLFxuICAgICAgbGlmZTogZHVyYXRpb24sXG4gICAgICBtYXhMaWZlOiBkdXJhdGlvbixcbiAgICAgIGFwcGxpZWRIaXQ6IGZhbHNlLFxuICAgICAgbWVzaDogZ3JwLFxuICAgIH07XG4gICAgdGhpcy5hcmVhcy5wdXNoKGZ4KTtcbiAgICB0aGlzLnNwYXduQnVyc3QoeyB4OiBwb3MueCwgeTogMS4wLCB6OiBwb3MueiB9LCBFTEVNRU5UX0NPTE9SU1tlbGVtZW50XSwgMjIsIDguNSwgMS40LCA3KTtcbiAgICByZXR1cm4gZng7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zY2VuZS5yZW1vdmUocC5tZXNoKTtcbiAgICAgICAgKHAubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCkuZGlzcG9zZSgpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52ZWwueSAtPSBwLmdyYXZpdHkgKiBkdDtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi5hZGRTY2FsZWRWZWN0b3IocC52ZWwsIGR0KTtcbiAgICAgIHAubWVzaC5yb3RhdGlvbi54ICs9IGR0ICogNDtcbiAgICAgIHAubWVzaC5yb3RhdGlvbi55ICs9IGR0ICogNTtcbiAgICAgIGNvbnN0IHJhdGlvID0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgcC5tZXNoLnNjYWxlLnNldFNjYWxhcihwLnNjYWxlICogcmF0aW8pO1xuICAgICAgKHAubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCkub3BhY2l0eSA9IHJhdGlvO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByaXNpbmcgc3RvbmUgYmFycmllcnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5iYXJyaWVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmFycmllcnNbaV07XG4gICAgICBiLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoYi5saWZlID4gMC42KSB7XG4gICAgICAgIGIubWVzaC5wb3NpdGlvbi55ICs9IChiLnRhcmdldFkgLSBiLm1lc2gucG9zaXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDEyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGIubWVzaC5wb3NpdGlvbi55IC09IGR0ICogMy41O1xuICAgICAgfVxuICAgICAgaWYgKGIubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2NlbmUucmVtb3ZlKGIubWVzaCk7XG4gICAgICAgIGIubWVzaC5nZW9tZXRyeS5kaXNwb3NlKCk7XG4gICAgICAgIHRoaXMuYmFycmllcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhcmVhIGVmZmVjdHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5hcmVhcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYSA9IHRoaXMuYXJlYXNbaV07XG4gICAgICBhLmxpZmUgLT0gZHQ7XG4gICAgICBhLm1lc2gucm90YXRpb24ueSArPSBkdCAqIDMuODtcbiAgICAgIGNvbnN0IHQgPSAxIC0gYS5saWZlIC8gYS5tYXhMaWZlO1xuICAgICAgaWYgKGEudGVjaG5pcXVlSWQgPT09ICdyYWZhZ2FfdmVsb3onKSB7XG4gICAgICAgIGEubWVzaC5zY2FsZS5zZXRTY2FsYXIoMC41ICsgdCAqIDEuNCk7XG4gICAgICB9IGVsc2UgaWYgKGEubGlmZSA8IDAuMzUpIHtcbiAgICAgICAgYS5tZXNoLnNjYWxlLnNldFNjYWxhcihNYXRoLm1heCgwLjA1LCBhLmxpZmUgLyAwLjM1KSk7XG4gICAgICB9XG4gICAgICBpZiAoYS5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zY2VuZS5yZW1vdmUoYS5tZXNoKTtcbiAgICAgICAgdGhpcy5hcmVhcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNsZWFyQWxsKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnByb2plY3RpbGVzKSB0aGlzLnNjZW5lLnJlbW92ZShwLm1lc2gpO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhcnJpZXJzKSB0aGlzLnNjZW5lLnJlbW92ZShiLm1lc2gpO1xuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLmFyZWFzKSB0aGlzLnNjZW5lLnJlbW92ZShhLm1lc2gpO1xuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5wYXJ0aWNsZXMpIHRoaXMuc2NlbmUucmVtb3ZlKHB0Lm1lc2gpO1xuICAgIHRoaXMucHJvamVjdGlsZXMgPSBbXTtcbiAgICB0aGlzLmJhcnJpZXJzID0gW107XG4gICAgdGhpcy5hcmVhcyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBIb3dsLCBIb3dsZXIgfSBmcm9tICdob3dsZXInO1xuaW1wb3J0IHsgRWxlbWVudFR5cGUsIFNlYWxJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQXVkaW9NYW5hZ2VyIHtcbiAgcHJpdmF0ZSBiZ206IEhvd2wgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZnggPSBuZXcgTWFwPHN0cmluZywgSG93bD4oKTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIG11dGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5iZ20gPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbV9ydWlucy5tcDMnXSxcbiAgICAgIGxvb3A6IHRydWUsXG4gICAgICB2b2x1bWU6IDAuMzQsXG4gICAgICBwcmVsb2FkOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgY29uc3QgZmlsZXM6IFJlY29yZDxzdHJpbmcsIHsgZmlsZTogc3RyaW5nOyB2b2w6IG51bWJlciB9PiA9IHtcbiAgICAgIHNlYWxfMTogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfMS53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIHNlYWxfMjogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfMi53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIHNlYWxfMzogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfMy53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIHNlYWxfNDogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfNC53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIHNlYWxfNTogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfNS53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIHNlYWxfNjogeyBmaWxlOiAnYXNzZXRzL2F1ZGlvL3NlYWxfNi53YXYnLCB2b2w6IDAuNjUgfSxcbiAgICAgIGNhc3RfZnVlZ286IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9jYXN0X2ZpcmUud2F2Jywgdm9sOiAwLjcyIH0sXG4gICAgICBjYXN0X2FndWE6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9jYXN0X3dhdGVyLndhdicsIHZvbDogMC43MiB9LFxuICAgICAgY2FzdF90aWVycmE6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9jYXN0X2VhcnRoLndhdicsIHZvbDogMC43OCB9LFxuICAgICAgY2FzdF9haXJlOiB7IGZpbGU6ICdhc3NldHMvYXVkaW8vY2FzdF9haXIud2F2Jywgdm9sOiAwLjcyIH0sXG4gICAgICBjYXN0X3VsdGltYXRlOiB7IGZpbGU6ICdhc3NldHMvYXVkaW8vY2FzdF91bHRpbWF0ZS53YXYnLCB2b2w6IDAuODIgfSxcbiAgICAgIGRhc2g6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9kYXNoLndhdicsIHZvbDogMC42IH0sXG4gICAgICBoaXQ6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9oaXQud2F2Jywgdm9sOiAwLjc1IH0sXG4gICAgICBzaGllbGQ6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9zaGllbGRfYmxvY2sud2F2Jywgdm9sOiAwLjcyIH0sXG4gICAgICBjYW5jZWw6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby9jYW5jZWwud2F2Jywgdm9sOiAwLjUgfSxcbiAgICAgIHZpY3Rvcnk6IHsgZmlsZTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsIHZvbDogMC43NSB9LFxuICAgICAgZGVmZWF0OiB7IGZpbGU6ICdhc3NldHMvYXVkaW8vZGVmZWF0LndhdicsIHZvbDogMC43NSB9LFxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IFtrZXksIGNmZ10gb2YgT2JqZWN0LmVudHJpZXMoZmlsZXMpKSB7XG4gICAgICB0aGlzLnNmeC5zZXQoXG4gICAgICAgIGtleSxcbiAgICAgICAgbmV3IEhvd2woe1xuICAgICAgICAgIHNyYzogW2NmZy5maWxlXSxcbiAgICAgICAgICB2b2x1bWU6IGNmZy52b2wsXG4gICAgICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICAgICAgfSlcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChIb3dsZXIuY3R4ICYmIEhvd2xlci5jdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYmdtICYmICF0aGlzLmJnbS5wbGF5aW5nKCkpIHtcbiAgICAgICAgdGhpcy5iZ20ucGxheSgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IHJlc3RyaWN0aW9uIGVycm9ycyBpbiBoZWFkbGVzcyBtb2RlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tdXRlZCA9ICF0aGlzLm11dGVkO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgcGxheVNlYWwoaWQ6IFNlYWxJZCk6IHZvaWQge1xuICAgIHRoaXMucGxheShgc2VhbF8ke2lkfWApO1xuICB9XG5cbiAgcHVibGljIHBsYXlDYXN0KGVsZW1lbnQ6IEVsZW1lbnRUeXBlLCBpc1VsdGltYXRlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5KGBjYXN0XyR7ZWxlbWVudH1gKTtcbiAgICBpZiAoaXNVbHRpbWF0ZSkge1xuICAgICAgdGhpcy5wbGF5KCdjYXN0X3VsdGltYXRlJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGggPSB0aGlzLnNmeC5nZXQoa2V5KTtcbiAgICBpZiAoaCkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgaC5wbGF5KCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgUm9vbU1lbWJlciwgUm9vbVJvbGUsIFNlYWxJZCwgVmVjMyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIE5ldE1lc3NhZ2Uge1xuICBtc2dJZDogc3RyaW5nO1xuICB0eXBlOlxuICAgIHwgJ2hlbGxvJ1xuICAgIHwgJ3ByZXNlbmNlJ1xuICAgIHwgJ3N0YXJ0X21hdGNoJ1xuICAgIHwgJ3JldHVybl9sb2JieSdcbiAgICB8ICdzdGF0ZSdcbiAgICB8ICdjYXN0J1xuICAgIHwgJ2hpdCdcbiAgICB8ICdyZW1hdGNoJ1xuICAgIHwgJ2xlYXZlJztcbiAgc2VuZGVySWQ6IHN0cmluZztcbiAgcm9vbUNvZGU6IHN0cmluZztcbiAgcGF5bG9hZD86IGFueTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBOZXRDYWxsYmFja3Mge1xuICBvbk1lbWJlcnNDaGFuZ2VkOiAobWVtYmVyczogUm9vbU1lbWJlcltdKSA9PiB2b2lkO1xuICBvbk1hdGNoU3RhcnQ6IChtZW1iZXJzOiBSb29tTWVtYmVyW10pID0+IHZvaWQ7XG4gIG9uUmV0dXJuVG9Mb2JieTogKCkgPT4gdm9pZDtcbiAgb25QZWVyRGlzY29ubmVjdGVkOiAobWVtYmVySWQ6IHN0cmluZywgcmVtYWluaW5nOiBSb29tTWVtYmVyW10pID0+IHZvaWQ7XG4gIG9uUmVtb3RlU3RhdGU6IChkYXRhOiB7XG4gICAgcG9zOiBWZWMzO1xuICAgIHZlbDogVmVjMztcbiAgICB5YXc6IG51bWJlcjtcbiAgICBocDogbnVtYmVyO1xuICAgIHNwaXJpdDogbnVtYmVyO1xuICAgIHNlYWxzOiBTZWFsSWRbXTtcbiAgICBzaGllbGRUaW1lcjogbnVtYmVyO1xuICAgIHNsb3dUaW1lcjogbnVtYmVyO1xuICAgIGRhc2hUaW1lcjogbnVtYmVyO1xuICB9KSA9PiB2b2lkO1xuICBvblJlbW90ZUNhc3Q6IChkYXRhOiB7IHRlY2huaXF1ZUlkOiBzdHJpbmc7IG9yaWdpbjogVmVjMzsgZGlyOiBWZWMzOyB0YXJnZXRQb3M6IFZlYzMgfSkgPT4gdm9pZDtcbiAgb25SZW1vdGVEYW1hZ2U6IChkYXRhOiB7IGFtb3VudDogbnVtYmVyOyBrbm9ja2JhY2s6IFZlYzM7IHNsb3c/OiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgb25SZW1vdGVSZW1hdGNoOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgVHJhY2tlZE1lbWJlciBleHRlbmRzIFJvb21NZW1iZXIge1xuICBsYXN0U2VlbjogbnVtYmVyO1xufVxuXG5jb25zdCBDT0RFX0NIQVJTID0gJ0FCQ0RFRkdISktMTU5QUVJTVFVWV1hZWjIzNDU2Nzg5JztcbmNvbnN0IEhFQVJUQkVBVF9NUyA9IDE0MDA7XG5jb25zdCBTVEFMRV9USU1FT1VUX01TID0gNzAwMDtcblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlUm9vbUNvZGUobGVuZ3RoID0gNSk6IHN0cmluZyB7XG4gIGxldCBvdXQgPSAnJztcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgIG91dCArPSBDT0RFX0NIQVJTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIENPREVfQ0hBUlMubGVuZ3RoKV07XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGNsYXNzIFByaXZhdGVSb29tU2Vzc2lvbiB7XG4gIHB1YmxpYyByZWFkb25seSByb29tQ29kZTogc3RyaW5nO1xuICBwdWJsaWMgcmVhZG9ubHkgcm9sZTogUm9vbVJvbGU7XG4gIHB1YmxpYyByZWFkb25seSBwZWVySWQ6IHN0cmluZztcblxuICBwcml2YXRlIHBsYXllck5hbWU6IHN0cmluZztcbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGpvaW5lZEF0OiBudW1iZXI7XG4gIHByaXZhdGUgbWVtYmVycyA9IG5ldyBNYXA8c3RyaW5nLCBUcmFja2VkTWVtYmVyPigpO1xuICBwcml2YXRlIHNlZW5Nc2dJZHM6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgc2Vlbk1zZ1NldCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGxhc3RNYXRjaElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtc2dTZXEgPSAwO1xuXG4gIHByaXZhdGUgY2hhbm5lbDogQnJvYWRjYXN0Q2hhbm5lbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbGxiYWNrczogTmV0Q2FsbGJhY2tzO1xuICBwcml2YXRlIHN0b3JhZ2VIYW5kbGVyOiAoKGV2OiBTdG9yYWdlRXZlbnQpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdW5sb2FkSGFuZGxlcjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RvcmFnZUtleTogc3RyaW5nO1xuICBwcml2YXRlIGhlYXJ0YmVhdEludGVydmFsOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkaXNwb3NlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHJvb21Db2RlOiBzdHJpbmcsIHJvbGU6IFJvb21Sb2xlLCBwbGF5ZXJOYW1lOiBzdHJpbmcsIGNhbGxiYWNrczogTmV0Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5yb29tQ29kZSA9IHJvb21Db2RlLnRyaW0oKS50b1VwcGVyQ2FzZSgpO1xuICAgIHRoaXMucm9sZSA9IHJvbGU7XG4gICAgdGhpcy5wbGF5ZXJOYW1lID0gcGxheWVyTmFtZTtcbiAgICB0aGlzLmpvaW5lZEF0ID0gRGF0ZS5ub3coKTtcbiAgICB0aGlzLnBlZXJJZCA9IGAke3JvbGV9XyR7TWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc2xpY2UoMiwgOCl9YDtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnN0b3JhZ2VLZXkgPSBgc29tYnJhX3NlbGxvc19yb29tXyR7dGhpcy5yb29tQ29kZX1gO1xuXG4gICAgdGhpcy5tZW1iZXJzLnNldCh0aGlzLnBlZXJJZCwge1xuICAgICAgaWQ6IHRoaXMucGVlcklkLFxuICAgICAgbmFtZTogdGhpcy5wbGF5ZXJOYW1lLFxuICAgICAgcm9sZTogdGhpcy5yb2xlLFxuICAgICAgcmVhZHk6IHRoaXMucmVhZHksXG4gICAgICBqb2luZWRBdDogdGhpcy5qb2luZWRBdCxcbiAgICAgIGxhc3RTZWVuOiBEYXRlLm5vdygpLFxuICAgIH0pO1xuXG4gICAgLy8gTGF5ZXIgMTogQnJvYWRjYXN0Q2hhbm5lbCAoZmFzdCwgemVyby1sYXRlbmN5IGNyb3NzLXRhYiBzYW1lLW9yaWdpbiBQVlApXG4gICAgaWYgKHR5cGVvZiBCcm9hZGNhc3RDaGFubmVsICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5jaGFubmVsID0gbmV3IEJyb2FkY2FzdENoYW5uZWwoYHNvbWJyYS1zZWxsb3MtJHt0aGlzLnJvb21Db2RlfWApO1xuICAgICAgICB0aGlzLmNoYW5uZWwub25tZXNzYWdlID0gKGV2OiBNZXNzYWdlRXZlbnQpID0+IHtcbiAgICAgICAgICB0aGlzLmhhbmRsZU1lc3NhZ2UoZXYuZGF0YSBhcyBOZXRNZXNzYWdlKTtcbiAgICAgICAgfTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICB0aGlzLmNoYW5uZWwgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExheWVyIDI6IGxvY2FsU3RvcmFnZSBldmVudCByZWxheSBmYWxsYmFja1xuICAgIHRoaXMuc3RvcmFnZUhhbmRsZXIgPSAoZXY6IFN0b3JhZ2VFdmVudCkgPT4ge1xuICAgICAgaWYgKGV2LmtleSAhPT0gdGhpcy5zdG9yYWdlS2V5IHx8ICFldi5uZXdWYWx1ZSkgcmV0dXJuO1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgbXNnID0gSlNPTi5wYXJzZShldi5uZXdWYWx1ZSkgYXMgTmV0TWVzc2FnZTtcbiAgICAgICAgdGhpcy5oYW5kbGVNZXNzYWdlKG1zZyk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIG1hbGZvcm1lZCBtZXNzYWdlc1xuICAgICAgfVxuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3N0b3JhZ2UnLCB0aGlzLnN0b3JhZ2VIYW5kbGVyKTtcblxuICAgIHRoaXMudW5sb2FkSGFuZGxlciA9ICgpID0+IHtcbiAgICAgIHRoaXMuc2VuZCh7IHR5cGU6ICdsZWF2ZScgfSk7XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldW5sb2FkJywgdGhpcy51bmxvYWRIYW5kbGVyKTtcblxuICAgIC8vIEFubm91bmNlIHByZXNlbmNlIHRvIGV4aXN0aW5nIG1lbWJlcnMgaW4gdGhlIHJvb21cbiAgICB0aGlzLnNlbmQoeyB0eXBlOiAnaGVsbG8nLCBwYXlsb2FkOiB0aGlzLmdldFNlbGZQcmVzZW5jZSgpIH0pO1xuXG4gICAgLy8gUGVyaW9kaWMgaGVhcnRiZWF0ICsgc3RhbGUgcGVlciBwcnVuaW5nXG4gICAgdGhpcy5oZWFydGJlYXRJbnRlcnZhbCA9IHdpbmRvdy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAodGhpcy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgICAgY29uc3Qgbm93ID0gRGF0ZS5ub3coKTtcbiAgICAgIGNvbnN0IHNlbGYgPSB0aGlzLm1lbWJlcnMuZ2V0KHRoaXMucGVlcklkKTtcbiAgICAgIGlmIChzZWxmKSBzZWxmLmxhc3RTZWVuID0gbm93O1xuXG4gICAgICB0aGlzLnNlbmQoeyB0eXBlOiAncHJlc2VuY2UnLCBwYXlsb2FkOiB0aGlzLmdldFNlbGZQcmVzZW5jZSgpIH0pO1xuXG4gICAgICBsZXQgcHJ1bmVkID0gZmFsc2U7XG4gICAgICBmb3IgKGNvbnN0IFtpZCwgbV0gb2YgdGhpcy5tZW1iZXJzLmVudHJpZXMoKSkge1xuICAgICAgICBpZiAoaWQgIT09IHRoaXMucGVlcklkICYmIG5vdyAtIG0ubGFzdFNlZW4gPiBTVEFMRV9USU1FT1VUX01TKSB7XG4gICAgICAgICAgdGhpcy5tZW1iZXJzLmRlbGV0ZShpZCk7XG4gICAgICAgICAgcHJ1bmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBlZXJEaXNjb25uZWN0ZWQoaWQsIHRoaXMuZ2V0TWVtYmVycygpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHBydW5lZCkge1xuICAgICAgICB0aGlzLmVtaXRNZW1iZXJzQ2hhbmdlZCgpO1xuICAgICAgfVxuICAgIH0sIEhFQVJUQkVBVF9NUyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0IGNvbm5lY3RlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZW1iZXJzLnNpemUgPj0gMjtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgaXNSZWFkeSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5yZWFkeTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRNZW1iZXJzKCk6IFJvb21NZW1iZXJbXSB7XG4gICAgcmV0dXJuIEFycmF5LmZyb20odGhpcy5tZW1iZXJzLnZhbHVlcygpKVxuICAgICAgLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgICAgaWYgKGEucm9sZSAhPT0gYi5yb2xlKSByZXR1cm4gYS5yb2xlID09PSAnaG9zdCcgPyAtMSA6IDE7XG4gICAgICAgIGlmIChhLmpvaW5lZEF0ICE9PSBiLmpvaW5lZEF0KSByZXR1cm4gYS5qb2luZWRBdCAtIGIuam9pbmVkQXQ7XG4gICAgICAgIHJldHVybiBhLmlkLmxvY2FsZUNvbXBhcmUoYi5pZCk7XG4gICAgICB9KVxuICAgICAgLm1hcCgoeyBpZCwgbmFtZSwgcm9sZSwgcmVhZHksIGpvaW5lZEF0IH0pID0+ICh7IGlkLCBuYW1lLCByb2xlLCByZWFkeSwgam9pbmVkQXQgfSkpO1xuICB9XG5cbiAgcHVibGljIGNhblN0YXJ0TWF0Y2goKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMucm9sZSAhPT0gJ2hvc3QnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMubWVtYmVycy5zaXplIDwgMikgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1lbWJlcnMudmFsdWVzKCkpIHtcbiAgICAgIGlmICghbS5yZWFkeSkgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQbGF5ZXJOYW1lKG5hbWU6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghbmFtZSB8fCBuYW1lID09PSB0aGlzLnBsYXllck5hbWUpIHJldHVybjtcbiAgICB0aGlzLnBsYXllck5hbWUgPSBuYW1lO1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzLm1lbWJlcnMuZ2V0KHRoaXMucGVlcklkKTtcbiAgICBpZiAoc2VsZikge1xuICAgICAgc2VsZi5uYW1lID0gbmFtZTtcbiAgICAgIHNlbGYubGFzdFNlZW4gPSBEYXRlLm5vdygpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRNZW1iZXJzQ2hhbmdlZCgpO1xuICAgIHRoaXMuc2VuZCh7IHR5cGU6ICdwcmVzZW5jZScsIHBheWxvYWQ6IHRoaXMuZ2V0U2VsZlByZXNlbmNlKCkgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkocmVhZHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yZWFkeSA9PT0gcmVhZHkpIHJldHVybjtcbiAgICB0aGlzLnJlYWR5ID0gcmVhZHk7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXMubWVtYmVycy5nZXQodGhpcy5wZWVySWQpO1xuICAgIGlmIChzZWxmKSB7XG4gICAgICBzZWxmLnJlYWR5ID0gcmVhZHk7XG4gICAgICBzZWxmLmxhc3RTZWVuID0gRGF0ZS5ub3coKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0TWVtYmVyc0NoYW5nZWQoKTtcbiAgICB0aGlzLnNlbmQoeyB0eXBlOiAncHJlc2VuY2UnLCBwYXlsb2FkOiB0aGlzLmdldFNlbGZQcmVzZW5jZSgpIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVJlYWR5KCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuc2V0UmVhZHkoIXRoaXMucmVhZHkpO1xuICAgIHJldHVybiB0aGlzLnJlYWR5O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TWF0Y2goKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLmNhblN0YXJ0TWF0Y2goKSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG1hdGNoSWQgPSBgJHt0aGlzLnBlZXJJZH1fJHtEYXRlLm5vdygpfWA7XG4gICAgdGhpcy5sYXN0TWF0Y2hJZCA9IG1hdGNoSWQ7XG4gICAgY29uc3QgbWVtYmVycyA9IHRoaXMuZ2V0TWVtYmVycygpO1xuICAgIHRoaXMuc2VuZCh7XG4gICAgICB0eXBlOiAnc3RhcnRfbWF0Y2gnLFxuICAgICAgcGF5bG9hZDogeyBtYXRjaElkLCBtZW1iZXJzIH0sXG4gICAgfSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25NYXRjaFN0YXJ0KG1lbWJlcnMpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJldHVyblRvTG9iYnkoKTogdm9pZCB7XG4gICAgdGhpcy5yZWFkeSA9IGZhbHNlO1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzLm1lbWJlcnMuZ2V0KHRoaXMucGVlcklkKTtcbiAgICBpZiAoc2VsZikge1xuICAgICAgc2VsZi5yZWFkeSA9IGZhbHNlO1xuICAgICAgc2VsZi5sYXN0U2VlbiA9IERhdGUubm93KCk7XG4gICAgfVxuICAgIHRoaXMuc2VuZCh7IHR5cGU6ICdyZXR1cm5fbG9iYnknLCBwYXlsb2FkOiB0aGlzLmdldFNlbGZQcmVzZW5jZSgpIH0pO1xuICAgIHRoaXMuZW1pdE1lbWJlcnNDaGFuZ2VkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNlbGZQcmVzZW5jZSgpOiBSb29tTWVtYmVyIHtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IHRoaXMucGVlcklkLFxuICAgICAgbmFtZTogdGhpcy5wbGF5ZXJOYW1lLFxuICAgICAgcm9sZTogdGhpcy5yb2xlLFxuICAgICAgcmVhZHk6IHRoaXMucmVhZHksXG4gICAgICBqb2luZWRBdDogdGhpcy5qb2luZWRBdCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0TWVtYmVyc0NoYW5nZWQoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3Mub25NZW1iZXJzQ2hhbmdlZCh0aGlzLmdldE1lbWJlcnMoKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbWVtYmVyTXNnSWQobXNnSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGlmICghbXNnSWQpIHJldHVybiB0cnVlO1xuICAgIGlmICh0aGlzLnNlZW5Nc2dTZXQuaGFzKG1zZ0lkKSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc2Vlbk1zZ1NldC5hZGQobXNnSWQpO1xuICAgIHRoaXMuc2Vlbk1zZ0lkcy5wdXNoKG1zZ0lkKTtcbiAgICBpZiAodGhpcy5zZWVuTXNnSWRzLmxlbmd0aCA+IDk2KSB7XG4gICAgICBjb25zdCBvbGRlc3QgPSB0aGlzLnNlZW5Nc2dJZHMuc2hpZnQoKTtcbiAgICAgIGlmIChvbGRlc3QpIHRoaXMuc2Vlbk1zZ1NldC5kZWxldGUob2xkZXN0KTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHVwc2VydFJlbW90ZU1lbWJlcihzZW5kZXJJZDogc3RyaW5nLCBwYXlsb2FkOiBhbnkpOiBib29sZWFuIHtcbiAgICBpZiAoIXBheWxvYWQgfHwgdHlwZW9mIHBheWxvYWQubmFtZSAhPT0gJ3N0cmluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBub3cgPSBEYXRlLm5vdygpO1xuICAgIGNvbnN0IHJvbGU6IFJvb21Sb2xlID0gcGF5bG9hZC5yb2xlID09PSAnaG9zdCcgPyAnaG9zdCcgOiAnZ3Vlc3QnO1xuICAgIGNvbnN0IHJlYWR5ID0gQm9vbGVhbihwYXlsb2FkLnJlYWR5KTtcbiAgICBjb25zdCBqb2luZWRBdCA9IHR5cGVvZiBwYXlsb2FkLmpvaW5lZEF0ID09PSAnbnVtYmVyJyA/IHBheWxvYWQuam9pbmVkQXQgOiBub3c7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLm1lbWJlcnMuZ2V0KHNlbmRlcklkKTtcblxuICAgIGlmICghZXhpc3RpbmcpIHtcbiAgICAgIHRoaXMubWVtYmVycy5zZXQoc2VuZGVySWQsIHtcbiAgICAgICAgaWQ6IHNlbmRlcklkLFxuICAgICAgICBuYW1lOiBwYXlsb2FkLm5hbWUsXG4gICAgICAgIHJvbGUsXG4gICAgICAgIHJlYWR5LFxuICAgICAgICBqb2luZWRBdCxcbiAgICAgICAgbGFzdFNlZW46IG5vdyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgY2hhbmdlZCA9XG4gICAgICBleGlzdGluZy5uYW1lICE9PSBwYXlsb2FkLm5hbWUgfHxcbiAgICAgIGV4aXN0aW5nLnJvbGUgIT09IHJvbGUgfHxcbiAgICAgIGV4aXN0aW5nLnJlYWR5ICE9PSByZWFkeTtcbiAgICBleGlzdGluZy5uYW1lID0gcGF5bG9hZC5uYW1lO1xuICAgIGV4aXN0aW5nLnJvbGUgPSByb2xlO1xuICAgIGV4aXN0aW5nLnJlYWR5ID0gcmVhZHk7XG4gICAgZXhpc3RpbmcubGFzdFNlZW4gPSBub3c7XG4gICAgcmV0dXJuIGNoYW5nZWQ7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU1lc3NhZ2UobXNnOiBOZXRNZXNzYWdlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoIW1zZyB8fCBtc2cuc2VuZGVySWQgPT09IHRoaXMucGVlcklkIHx8IG1zZy5yb29tQ29kZSAhPT0gdGhpcy5yb29tQ29kZSkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5yZW1lbWJlck1zZ0lkKG1zZy5tc2dJZCkpIHJldHVybjtcblxuICAgIGlmIChtc2cudHlwZSA9PT0gJ2hlbGxvJykge1xuICAgICAgY29uc3QgY2hhbmdlZCA9IHRoaXMudXBzZXJ0UmVtb3RlTWVtYmVyKG1zZy5zZW5kZXJJZCwgbXNnLnBheWxvYWQpO1xuICAgICAgLy8gUmVwbHkgd2l0aCBvdXIgb3duIHByZXNlbmNlIHNvIHRoZSBuZXdjb21lciBsZWFybnMgYWJvdXQgdXMgaW1tZWRpYXRlbHlcbiAgICAgIHRoaXMuc2VuZCh7IHR5cGU6ICdwcmVzZW5jZScsIHBheWxvYWQ6IHRoaXMuZ2V0U2VsZlByZXNlbmNlKCkgfSk7XG4gICAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgICB0aGlzLmVtaXRNZW1iZXJzQ2hhbmdlZCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAobXNnLnR5cGUgPT09ICdwcmVzZW5jZScpIHtcbiAgICAgIGNvbnN0IGNoYW5nZWQgPSB0aGlzLnVwc2VydFJlbW90ZU1lbWJlcihtc2cuc2VuZGVySWQsIG1zZy5wYXlsb2FkKTtcbiAgICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICAgIHRoaXMuZW1pdE1lbWJlcnNDaGFuZ2VkKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChtc2cudHlwZSA9PT0gJ3N0YXJ0X21hdGNoJykge1xuICAgICAgY29uc3QgbWF0Y2hJZCA9IG1zZy5wYXlsb2FkPy5tYXRjaElkID8/IG51bGw7XG4gICAgICBpZiAobWF0Y2hJZCAmJiBtYXRjaElkID09PSB0aGlzLmxhc3RNYXRjaElkKSByZXR1cm47XG4gICAgICB0aGlzLmxhc3RNYXRjaElkID0gbWF0Y2hJZDtcbiAgICAgIGlmIChBcnJheS5pc0FycmF5KG1zZy5wYXlsb2FkPy5tZW1iZXJzKSkge1xuICAgICAgICBmb3IgKGNvbnN0IG0gb2YgbXNnLnBheWxvYWQubWVtYmVycyBhcyBSb29tTWVtYmVyW10pIHtcbiAgICAgICAgICBpZiAobS5pZCAmJiBtLmlkICE9PSB0aGlzLnBlZXJJZCkge1xuICAgICAgICAgICAgdGhpcy51cHNlcnRSZW1vdGVNZW1iZXIobS5pZCwgbSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk1hdGNoU3RhcnQodGhpcy5nZXRNZW1iZXJzKCkpO1xuICAgIH0gZWxzZSBpZiAobXNnLnR5cGUgPT09ICdyZXR1cm5fbG9iYnknKSB7XG4gICAgICB0aGlzLnVwc2VydFJlbW90ZU1lbWJlcihtc2cuc2VuZGVySWQsIHsgLi4uKG1zZy5wYXlsb2FkID8/IHt9KSwgcmVhZHk6IGZhbHNlIH0pO1xuICAgICAgdGhpcy5yZWFkeSA9IGZhbHNlO1xuICAgICAgY29uc3Qgc2VsZiA9IHRoaXMubWVtYmVycy5nZXQodGhpcy5wZWVySWQpO1xuICAgICAgaWYgKHNlbGYpIHNlbGYucmVhZHkgPSBmYWxzZTtcbiAgICAgIHRoaXMuZW1pdE1lbWJlcnNDaGFuZ2VkKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJldHVyblRvTG9iYnkoKTtcbiAgICB9IGVsc2UgaWYgKG1zZy50eXBlID09PSAnc3RhdGUnICYmIG1zZy5wYXlsb2FkKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5tZW1iZXJzLmdldChtc2cuc2VuZGVySWQpO1xuICAgICAgaWYgKG0pIG0ubGFzdFNlZW4gPSBEYXRlLm5vdygpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZW1vdGVTdGF0ZShtc2cucGF5bG9hZCk7XG4gICAgfSBlbHNlIGlmIChtc2cudHlwZSA9PT0gJ2Nhc3QnICYmIG1zZy5wYXlsb2FkKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlbW90ZUNhc3QobXNnLnBheWxvYWQpO1xuICAgIH0gZWxzZSBpZiAobXNnLnR5cGUgPT09ICdoaXQnICYmIG1zZy5wYXlsb2FkKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlbW90ZURhbWFnZShtc2cucGF5bG9hZCk7XG4gICAgfSBlbHNlIGlmIChtc2cudHlwZSA9PT0gJ3JlbWF0Y2gnKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlbW90ZVJlbWF0Y2goKTtcbiAgICB9IGVsc2UgaWYgKG1zZy50eXBlID09PSAnbGVhdmUnKSB7XG4gICAgICBpZiAodGhpcy5tZW1iZXJzLmRlbGV0ZShtc2cuc2VuZGVySWQpKSB7XG4gICAgICAgIGNvbnN0IHJlbWFpbmluZyA9IHRoaXMuZ2V0TWVtYmVycygpO1xuICAgICAgICB0aGlzLmVtaXRNZW1iZXJzQ2hhbmdlZCgpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBlZXJEaXNjb25uZWN0ZWQobXNnLnNlbmRlcklkLCByZW1haW5pbmcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZW5kKHBhcnRpYWw6IE9taXQ8TmV0TWVzc2FnZSwgJ3NlbmRlcklkJyB8ICdyb29tQ29kZScgfCAnbXNnSWQnPik6IHZvaWQge1xuICAgIGNvbnN0IG1zZzogTmV0TWVzc2FnZSA9IHtcbiAgICAgIC4uLnBhcnRpYWwsXG4gICAgICBtc2dJZDogYCR7dGhpcy5wZWVySWR9XyR7Kyt0aGlzLm1zZ1NlcX1fJHtEYXRlLm5vdygpfWAsXG4gICAgICBzZW5kZXJJZDogdGhpcy5wZWVySWQsXG4gICAgICByb29tQ29kZTogdGhpcy5yb29tQ29kZSxcbiAgICB9O1xuICAgIGlmICh0aGlzLmNoYW5uZWwpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMuY2hhbm5lbC5wb3N0TWVzc2FnZShtc2cpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZVxuICAgICAgfVxuICAgIH1cbiAgICB0cnkge1xuICAgICAgd2luZG93LmxvY2FsU3RvcmFnZS5zZXRJdGVtKHRoaXMuc3RvcmFnZUtleSwgSlNPTi5zdHJpbmdpZnkoeyAuLi5tc2csIF90OiBEYXRlLm5vdygpIH0pKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgd2l0aG91dCBsb2NhbFN0b3JhZ2VcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRoaXMuZGlzcG9zZWQgPSB0cnVlO1xuICAgIHRoaXMuc2VuZCh7IHR5cGU6ICdsZWF2ZScgfSk7XG4gICAgaWYgKHRoaXMuaGVhcnRiZWF0SW50ZXJ2YWwgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhckludGVydmFsKHRoaXMuaGVhcnRiZWF0SW50ZXJ2YWwpO1xuICAgICAgdGhpcy5oZWFydGJlYXRJbnRlcnZhbCA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLmNoYW5uZWwpIHtcbiAgICAgIHRoaXMuY2hhbm5lbC5jbG9zZSgpO1xuICAgICAgdGhpcy5jaGFubmVsID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RvcmFnZUhhbmRsZXIpIHtcbiAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdzdG9yYWdlJywgdGhpcy5zdG9yYWdlSGFuZGxlcik7XG4gICAgICB0aGlzLnN0b3JhZ2VIYW5kbGVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMudW5sb2FkSGFuZGxlcikge1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsIHRoaXMudW5sb2FkSGFuZGxlcik7XG4gICAgICB0aGlzLnVubG9hZEhhbmRsZXIgPSBudWxsO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEZpZ2h0ZXJTdGF0ZSwgVGVjaG5pcXVlRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBURUNITklRVUVTIH0gZnJvbSAnLi9zZWFscyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQWlBY3Rpb24ge1xuICBtb3ZlWDogbnVtYmVyO1xuICBtb3ZlWjogbnVtYmVyO1xuICBqdW1wOiBib29sZWFuO1xuICBkYXNoOiBib29sZWFuO1xuICBjYXN0VGVjaG5pcXVlOiBUZWNobmlxdWVEZWYgfCBudWxsO1xufVxuXG5leHBvcnQgY2xhc3MgTWFydGlhbEFpQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc3RyYWZlRGlyID0gMTtcbiAgcHJpdmF0ZSBzdHJhZmVUaW1lciA9IDEuNjtcbiAgcHJpdmF0ZSBjYXN0RGVjaXNpb25UaW1lciA9IDEuNDtcbiAgcHJpdmF0ZSB3ZWF2aW5nVGVjaDogVGVjaG5pcXVlRGVmIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2VhdmVTdGVwVGltZXIgPSAwO1xuXG4gIHB1YmxpYyByZXNldCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmFmZURpciA9IDE7XG4gICAgdGhpcy5zdHJhZmVUaW1lciA9IDEuNjtcbiAgICB0aGlzLmNhc3REZWNpc2lvblRpbWVyID0gMS40O1xuICAgIHRoaXMud2VhdmluZ1RlY2ggPSBudWxsO1xuICAgIHRoaXMud2VhdmVTdGVwVGltZXIgPSAwO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShcbiAgICBhaTogRmlnaHRlclN0YXRlLFxuICAgIHRhcmdldDogRmlnaHRlclN0YXRlLFxuICAgIGR0OiBudW1iZXIsXG4gICAgb25XZWF2ZVNlYWw6IChzZWFsOiBudW1iZXIpID0+IHZvaWRcbiAgKTogQWlBY3Rpb24ge1xuICAgIGNvbnN0IGFjdGlvbjogQWlBY3Rpb24gPSB7XG4gICAgICBtb3ZlWDogMCxcbiAgICAgIG1vdmVaOiAwLFxuICAgICAganVtcDogZmFsc2UsXG4gICAgICBkYXNoOiBmYWxzZSxcbiAgICAgIGNhc3RUZWNobmlxdWU6IG51bGwsXG4gICAgfTtcblxuICAgIGlmICghYWkuYWxpdmUgfHwgIXRhcmdldC5hbGl2ZSB8fCBhaS5zdHVuVGltZXIgPiAwKSByZXR1cm4gYWN0aW9uO1xuXG4gICAgY29uc3QgZHggPSB0YXJnZXQucG9zLnggLSBhaS5wb3MueDtcbiAgICBjb25zdCBkeiA9IHRhcmdldC5wb3MueiAtIGFpLnBvcy56O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeikgfHwgMC4wMDE7XG4gICAgY29uc3QgbnggPSBkeCAvIGRpc3Q7XG4gICAgY29uc3QgbnogPSBkeiAvIGRpc3Q7XG5cbiAgICAvLyBGYWNlIG9wcG9uZW50XG4gICAgYWkueWF3ID0gTWF0aC5hdGFuMihkeCwgZHopO1xuXG4gICAgLy8gU3RyYWZlIHN3aXRjaGluZ1xuICAgIHRoaXMuc3RyYWZlVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3RyYWZlVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zdHJhZmVEaXIgPSBNYXRoLnJhbmRvbSgpID4gMC41ID8gMSA6IC0xO1xuICAgICAgdGhpcy5zdHJhZmVUaW1lciA9IDEuMiArIE1hdGgucmFuZG9tKCkgKiAxLjQ7XG4gICAgfVxuXG4gICAgLy8gSWRlYWwgY29tYmF0IHJhbmdlIH4xMS0xNW1cbiAgICBjb25zdCBmb3J3YXJkQmlhcyA9IGRpc3QgPiAxNS41ID8gMC44NSA6IGRpc3QgPCA3LjUgPyAtMC43NSA6IDAuMTtcbiAgICBjb25zdCBwZXJwWCA9IC1ueiAqIHRoaXMuc3RyYWZlRGlyO1xuICAgIGNvbnN0IHBlcnBaID0gbnggKiB0aGlzLnN0cmFmZURpcjtcblxuICAgIGFjdGlvbi5tb3ZlWCA9IG54ICogZm9yd2FyZEJpYXMgKyBwZXJwWCAqIDAuODI7XG4gICAgYWN0aW9uLm1vdmVaID0gbnogKiBmb3J3YXJkQmlhcyArIHBlcnBaICogMC44MjtcblxuICAgIC8vIE9jY2FzaW9uYWwgYWdpbGUgZXZhc2lvbiBkYXNoIHdoZW4gcGxheWVyIGlzIHdlYXZpbmcgb3IgY2xvc2VcbiAgICBpZiAoYWkuZGFzaENvb2xkb3duIDw9IDAgJiYgKHRhcmdldC5zZWFsUXVldWUubGVuZ3RoID49IDIgfHwgZGlzdCA8IDYuNSkgJiYgTWF0aC5yYW5kb20oKSA8IGR0ICogMC44NSkge1xuICAgICAgYWN0aW9uLmRhc2ggPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIEhhbmQtc2VhbCB3ZWF2aW5nICYgY2FzdGluZ1xuICAgIGlmICh0aGlzLndlYXZpbmdUZWNoKSB7XG4gICAgICB0aGlzLndlYXZlU3RlcFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMud2VhdmVTdGVwVGltZXIgPD0gMCkge1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gYWkuc2VhbFF1ZXVlLmxlbmd0aDtcbiAgICAgICAgaWYgKG5leHRJZHggPCB0aGlzLndlYXZpbmdUZWNoLnNlYWxzLmxlbmd0aCkge1xuICAgICAgICAgIGNvbnN0IG5leHRTZWFsID0gdGhpcy53ZWF2aW5nVGVjaC5zZWFsc1tuZXh0SWR4XTtcbiAgICAgICAgICBhaS5zZWFsUXVldWUucHVzaChuZXh0U2VhbCk7XG4gICAgICAgICAgb25XZWF2ZVNlYWwobmV4dFNlYWwpO1xuICAgICAgICAgIHRoaXMud2VhdmVTdGVwVGltZXIgPSAwLjI4O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChhaS5zcGlyaXQgPj0gdGhpcy53ZWF2aW5nVGVjaC5zcGlyaXRDb3N0KSB7XG4gICAgICAgICAgICBhY3Rpb24uY2FzdFRlY2huaXF1ZSA9IHRoaXMud2VhdmluZ1RlY2g7XG4gICAgICAgICAgfVxuICAgICAgICAgIGFpLnNlYWxRdWV1ZSA9IFtdO1xuICAgICAgICAgIHRoaXMud2VhdmluZ1RlY2ggPSBudWxsO1xuICAgICAgICAgIHRoaXMuY2FzdERlY2lzaW9uVGltZXIgPSAxLjUgKyBNYXRoLnJhbmRvbSgpICogMS4yO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FzdERlY2lzaW9uVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5jYXN0RGVjaXNpb25UaW1lciA8PSAwICYmIGFpLnNwaXJpdCA+PSAyMCkge1xuICAgICAgICAvLyBDaG9vc2UgYSBmaXR0aW5nIHRlY2huaXF1ZSBiYXNlZCBvbiBFc3BcdTAwRURyaXR1IGFuZCBkaXN0YW5jZVxuICAgICAgICBjb25zdCBhZmZvcmRhYmxlID0gVEVDSE5JUVVFUy5maWx0ZXIoKHQpID0+IHtcbiAgICAgICAgICBpZiAoYWkuc3Bpcml0IDwgdC5zcGlyaXRDb3N0ICsgNCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgIGlmICh0LnRpZXIgPT09ICdkZWZpbml0aXZhJyAmJiBNYXRoLnJhbmRvbSgpID4gMC4zNSkgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgIGlmICh0LmlkID09PSAndGVycmVtb3RvX3J1aW5hcycgJiYgZGlzdCA+IDEwKSByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgaWYgKHQuaWQgPT09ICdtdXJvX3BldHJlbycgJiYgYWkuaHAgPiA2NSAmJiBNYXRoLnJhbmRvbSgpID4gMC4zKSByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0pO1xuICAgICAgICBpZiAoYWZmb3JkYWJsZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgdGhpcy53ZWF2aW5nVGVjaCA9IGFmZm9yZGFibGVbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogYWZmb3JkYWJsZS5sZW5ndGgpXTtcbiAgICAgICAgICBhaS5zZWFsUXVldWUgPSBbXTtcbiAgICAgICAgICB0aGlzLndlYXZlU3RlcFRpbWVyID0gMC4yMjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNhc3REZWNpc2lvblRpbWVyID0gMC44O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIGFjdGlvbjtcbiAgfVxufVxuIiwgImltcG9ydCB7IEZpZ2h0ZXJTdGF0ZSwgR2FtZU1vZGUsIEdhbWVTY3JlZW4sIExvYmJ5U25hcHNob3QsIE1hdGNoU3RhdHMsIFNlYWxJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgRUxFTUVOVF9DT0xPUlMsXG4gIEVMRU1FTlRfTEFCRUxTLFxuICBmaW5kRXhhY3RUZWNobmlxdWUsXG4gIGZpbmRQcmVmaXhUZWNobmlxdWVzLFxuICBmb3JtYXRTZWFsQ29tYm8sXG4gIFNFQUxfTElTVCxcbiAgU0VBTFMsXG4gIFRFQ0hOSVFVRVMsXG59IGZyb20gJy4vc2VhbHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVpSGFuZGxlcnMge1xuICBvblN0YXJ0QWk6ICgpID0+IHZvaWQ7XG4gIG9uQ3JlYXRlUm9vbTogKCkgPT4gdm9pZDtcbiAgb25Kb2luUm9vbTogKGNvZGU6IHN0cmluZykgPT4gdm9pZDtcbiAgb25QbGF5ZXJOYW1lQ2hhbmdlOiAobmFtZTogc3RyaW5nKSA9PiB2b2lkO1xuICBvblRvZ2dsZVJlYWR5OiAoKSA9PiB2b2lkO1xuICBvblN0YXJ0Um9vbU1hdGNoOiAoKSA9PiB2b2lkO1xuICBvblJldHVyblRvTG9iYnk6ICgpID0+IHZvaWQ7XG4gIG9uTG9iYnlCYWNrOiAoKSA9PiB2b2lkO1xuICBvbkNvcHlDb2RlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uRXhpdFRvTWVudTogKCkgPT4gdm9pZDtcbiAgb25SZW1hdGNoOiAoKSA9PiB2b2lkO1xuICBvblNlYWxDbGljazogKGlkOiBTZWFsSWQpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVWkge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGxvYmJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2JieS1vdmVybGF5JykhO1xuICBwcml2YXRlIGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgcHJpdmF0ZSBndWlkZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLW1vZGFsJykhO1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuICBwcml2YXRlIGNyb3NzaGFpciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjcm9zc2hhaXInKSE7XG5cbiAgcHJpdmF0ZSBwbGF5ZXJOYW1lSW5wdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtcGxheWVyLW5hbWUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGxvYmJ5TmFtZUlucHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lucHV0LWxvYmJ5LW5hbWUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHJvb21Db2RlSW5wdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtcm9vbS1jb2RlJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUVycm9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWVycm9yJykhO1xuXG4gIHByaXZhdGUgbG9iYnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2JieS10aXRsZScpITtcbiAgcHJpdmF0ZSBsb2JieVJvbGVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2JieS1yb2xlLWJhZGdlJykhO1xuICBwcml2YXRlIGxvYmJ5Q29kZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9iYnktY29kZS10ZXh0JykhO1xuICBwcml2YXRlIGxvYmJ5UmVhZHlDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2JieS1yZWFkeS1jb3VudCcpITtcbiAgcHJpdmF0ZSBsb2JieU1lbWJlckxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9iYnktbWVtYmVyLWxpc3QnKSE7XG4gIHByaXZhdGUgbG9iYnlTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9iYnktc3RhdHVzJykhO1xuICBwcml2YXRlIGJ0bkNvcHlDb2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb3B5LWNvZGUnKSE7XG4gIHByaXZhdGUgYnRuTG9iYnlSZWFkeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9iYnktcmVhZHknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Mb2JieVN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2JieS1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcGxheWVyTmFtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wbGF5ZXItbmFtZScpITtcbiAgcHJpdmF0ZSBocFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhwLXRleHQnKSE7XG4gIHByaXZhdGUgaHBCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhwLWJhcicpITtcbiAgcHJpdmF0ZSBzcGlyaXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zcGlyaXQtdGV4dCcpITtcbiAgcHJpdmF0ZSBzcGlyaXRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNwaXJpdC1iYXInKSE7XG4gIHByaXZhdGUgZGFzaFN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGFzaC1zdGF0dXMnKSE7XG4gIHByaXZhdGUgY2FtSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FtLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSBtb2RlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1vZGUtbGFiZWwnKSE7XG4gIHByaXZhdGUgc2NvcmVQbGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlLXBsYXllcicpITtcbiAgcHJpdmF0ZSBzY29yZVJpdmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZS1yaXZhbCcpITtcbiAgcHJpdmF0ZSB0aW1lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSBjYWxsb3V0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGxvdXQtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgcml2YWxOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yaXZhbC1uYW1lJykhO1xuICBwcml2YXRlIHJpdmFsSHBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yaXZhbC1ocC10ZXh0JykhO1xuICBwcml2YXRlIHJpdmFsSHBCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJpdmFsLWhwLWJhcicpITtcbiAgcHJpdmF0ZSByaXZhbFN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcml2YWwtc3RhdHVzJykhO1xuXG4gIHByaXZhdGUgc2VhbFNsb3RzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnNlYWwtc2xvdCcpKTtcbiAgcHJpdmF0ZSBzZWFsUHJldmlld05hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VhbC1wcmV2aWV3LW5hbWUnKSE7XG4gIHByaXZhdGUgc2VhbFByZXZpZXdIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYWwtcHJldmlldy1oaW50JykhO1xuICBwcml2YXRlIHNlYWxLZXlzUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlYWwta2V5cy1yb3cnKSE7XG5cbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b2dnbGUtbXV0ZScpITtcbiAgcHJpdmF0ZSBnYW1lb3ZlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXRpdGxlJykhO1xuICBwcml2YXRlIGdhbWVvdmVyU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItc3VidGl0bGUnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJTdGF0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1zdGF0cycpITtcbiAgcHJpdmF0ZSBidG5HYW1lb3ZlckxvYmJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYW1lb3Zlci1sb2JieScpITtcblxuICBwcml2YXRlIGd1aWRlT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGNhbGxvdXRUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczogVWlIYW5kbGVycykge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1haScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uU3RhcnRBaSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNyZWF0ZS1yb29tJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25DcmVhdGVSb29tKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tam9pbi1yb29tJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgY29kZSA9IHRoaXMucm9vbUNvZGVJbnB1dC52YWx1ZS50cmltKCkudG9VcHBlckNhc2UoKTtcbiAgICAgIGlmIChjb2RlLmxlbmd0aCA8IDQpIHtcbiAgICAgICAgdGhpcy50aXRsZUVycm9yLnRleHRDb250ZW50ID0gJ0ludHJvZHVjZSB1biBjXHUwMEYzZGlnbyBkZSBzYWxhIHZcdTAwRTFsaWRvICg0XHUyMDEzNiBjYXJhY3RlcmVzKS4nO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLnRpdGxlRXJyb3IudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIGhhbmRsZXJzLm9uSm9pblJvb20oY29kZSk7XG4gICAgfSk7XG4gICAgdGhpcy5yb29tQ29kZUlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tam9pbi1yb29tJykhLmNsaWNrKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnBsYXllck5hbWVJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMucGxheWVyTmFtZUlucHV0LnZhbHVlO1xuICAgICAgaWYgKHRoaXMubG9iYnlOYW1lSW5wdXQudmFsdWUgIT09IHZhbCkge1xuICAgICAgICB0aGlzLmxvYmJ5TmFtZUlucHV0LnZhbHVlID0gdmFsO1xuICAgICAgfVxuICAgICAgaGFuZGxlcnMub25QbGF5ZXJOYW1lQ2hhbmdlKHZhbCk7XG4gICAgfSk7XG4gICAgdGhpcy5sb2JieU5hbWVJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMubG9iYnlOYW1lSW5wdXQudmFsdWU7XG4gICAgICBpZiAodGhpcy5wbGF5ZXJOYW1lSW5wdXQudmFsdWUgIT09IHZhbCkge1xuICAgICAgICB0aGlzLnBsYXllck5hbWVJbnB1dC52YWx1ZSA9IHZhbDtcbiAgICAgIH1cbiAgICAgIGhhbmRsZXJzLm9uUGxheWVyTmFtZUNoYW5nZSh2YWwpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2JieS1iYWNrJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25Mb2JieUJhY2soKSk7XG4gICAgdGhpcy5idG5Db3B5Q29kZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uQ29weUNvZGUoKSk7XG4gICAgdGhpcy5idG5Mb2JieVJlYWR5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25Ub2dnbGVSZWFkeSgpKTtcbiAgICB0aGlzLmJ0bkxvYmJ5U3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblN0YXJ0Um9vbU1hdGNoKCkpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b2dnbGUtZ3VpZGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZUd1aWRlKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtZ3VpZGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNldEd1aWRlT3BlbihmYWxzZSkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gaGFuZGxlcnMub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBdWRpbzogTm8nIDogJ0F1ZGlvOiBTXHUwMEVEJztcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4aXQtbWVudScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uRXhpdFRvTWVudSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlbWF0Y2gnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblJlbWF0Y2goKSk7XG4gICAgdGhpcy5idG5HYW1lb3ZlckxvYmJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25SZXR1cm5Ub0xvYmJ5KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2FtZW92ZXItbWVudScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGhhbmRsZXJzLm9uRXhpdFRvTWVudSgpKTtcblxuICAgIHRoaXMucG9wdWxhdGVTZWFsQnV0dG9ucyhoYW5kbGVycy5vblNlYWxDbGljayk7XG4gICAgdGhpcy5wb3B1bGF0ZUd1aWRlTW9kYWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQbGF5ZXJOYW1lSW5wdXRzKG5hbWU6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChkb2N1bWVudC5hY3RpdmVFbGVtZW50ICE9PSB0aGlzLnBsYXllck5hbWVJbnB1dCkge1xuICAgICAgdGhpcy5wbGF5ZXJOYW1lSW5wdXQudmFsdWUgPSBuYW1lO1xuICAgIH1cbiAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5sb2JieU5hbWVJbnB1dCkge1xuICAgICAgdGhpcy5sb2JieU5hbWVJbnB1dC52YWx1ZSA9IG5hbWU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZVNlYWxCdXR0b25zKG9uQ2xpY2s6IChpZDogU2VhbElkKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zZWFsS2V5c1Jvdy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHMgb2YgU0VBTF9MSVNUKSB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgZWwuY2xhc3NOYW1lID0gJ3NlYWwta2V5LWJhZGdlJztcbiAgICAgIGVsLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGVsLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImtleS1jYXBcIj4ke3MuaWR9PC9zcGFuPjxzcGFuIGNsYXNzPVwic2VhbC1nbHlwaFwiIHN0eWxlPVwiY29sb3I6JHtzLmNvbG9yfVwiPiR7cy5nbHlwaH08L3NwYW4+PHNwYW4+JHtzLm5hbWV9PC9zcGFuPmA7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9uQ2xpY2socy5pZCkpO1xuICAgICAgdGhpcy5zZWFsS2V5c1Jvdy5hcHBlbmRDaGlsZChlbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUd1aWRlTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgYmFzaWNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJhc2ljcycpITtcbiAgICBjb25zdCB1bHRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLXVsdGltYXRlcycpITtcbiAgICBiYXNpY3MuaW5uZXJIVE1MID0gJyc7XG4gICAgdWx0cy5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgdCBvZiBURUNITklRVUVTKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICd0ZWNoLXJvdyc7XG4gICAgICBjYXJkLnN0eWxlLmJvcmRlckxlZnRDb2xvciA9IEVMRU1FTlRfQ09MT1JTW3QuZWxlbWVudF07XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRlY2gtcm93LXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVjaC1uYW1lXCI+JHt0Lm5hbWV9IDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEycHg7IGNvbG9yOiR7RUxFTUVOVF9DT0xPUlNbdC5lbGVtZW50XX1cIj4oJHtFTEVNRU5UX0xBQkVMU1t0LmVsZW1lbnRdfSk8L3NwYW4+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVjaC1jb3N0XCI+JHt0LnNwaXJpdENvc3R9IEVTUDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZWNoLWNvbWJvXCI+JHtmb3JtYXRTZWFsQ29tYm8odC5zZWFscyl9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZWNoLWRlc2NcIj4ke3QuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICBgO1xuICAgICAgaWYgKHQudGllciA9PT0gJ2Jhc2ljYScpIHtcbiAgICAgICAgYmFzaWNzLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdWx0cy5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKHNjcmVlbjogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnN0eWxlLmRpc3BsYXkgPSBzY3JlZW4gPT09ICd0aXRsZScgPyAnZmxleCcgOiAnbm9uZSc7XG4gICAgdGhpcy5sb2JieU92ZXJsYXkuc3R5bGUuZGlzcGxheSA9IHNjcmVlbiA9PT0gJ2xvYmJ5JyA/ICdmbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmh1ZExheWVyLnN0eWxlLmRpc3BsYXkgPSBzY3JlZW4gPT09ICdwbGF5aW5nJyA/ICdmbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5zdHlsZS5kaXNwbGF5ID0gc2NyZWVuID09PSAnZ2FtZW92ZXInID8gJ2ZsZXgnIDogJ25vbmUnO1xuICAgIHRoaXMuY3Jvc3NoYWlyLnN0eWxlLmRpc3BsYXkgPSBzY3JlZW4gPT09ICdwbGF5aW5nJyA/ICdibG9jaycgOiAnbm9uZSc7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNldEd1aWRlT3BlbihmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUxvYmJ5KHNuYXBzaG90OiBMb2JieVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgeyByb29tQ29kZSwgaXNIb3N0LCBsb2NhbElkLCBtZW1iZXJzLCBjYW5TdGFydCB9ID0gc25hcHNob3Q7XG5cbiAgICB0aGlzLmxvYmJ5VGl0bGUudGV4dENvbnRlbnQgPSAnU2FsYSBQcml2YWRhIFB2UCc7XG4gICAgdGhpcy5sb2JieVJvbGVCYWRnZS50ZXh0Q29udGVudCA9IGlzSG9zdCA/ICdBTkZJVFJJXHUwMEQzTicgOiAnSU5WSVRBRE8nO1xuICAgIHRoaXMubG9iYnlSb2xlQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtZ3Vlc3QnLCAhaXNIb3N0KTtcbiAgICB0aGlzLmxvYmJ5Q29kZVRleHQudGV4dENvbnRlbnQgPSByb29tQ29kZTtcblxuICAgIGNvbnN0IHRvdGFsID0gbWVtYmVycy5sZW5ndGg7XG4gICAgY29uc3QgcmVhZHlDb3VudCA9IG1lbWJlcnMuZmlsdGVyKChtKSA9PiBtLnJlYWR5KS5sZW5ndGg7XG4gICAgdGhpcy5sb2JieVJlYWR5Q291bnQudGV4dENvbnRlbnQgPSBgJHtyZWFkeUNvdW50fS8ke3RvdGFsfSBMaXN0b3NgO1xuXG4gICAgLy8gUmVuZGVyIGZ1bGwgcm9vbSBtZW1iZXIgbGlzdCBzYWZlbHkgd2l0aCBET00gbm9kZXNcbiAgICB0aGlzLmxvYmJ5TWVtYmVyTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG1lbWJlciBvZiBtZW1iZXJzKSB7XG4gICAgICBjb25zdCBpc0xvY2FsID0gbWVtYmVyLmlkID09PSBsb2NhbElkO1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ21lbWJlci1yb3cnO1xuICAgICAgaWYgKGlzTG9jYWwpIHJvdy5jbGFzc0xpc3QuYWRkKCdpcy1sb2NhbCcpO1xuICAgICAgaWYgKG1lbWJlci5yZWFkeSkgcm93LmNsYXNzTGlzdC5hZGQoJ2lzLXJlYWR5Jyk7XG5cbiAgICAgIGNvbnN0IGxlZnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGxlZnQuY2xhc3NOYW1lID0gJ21lbWJlci1sZWZ0JztcblxuICAgICAgY29uc3QgZG90ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgZG90LmNsYXNzTmFtZSA9ICdtZW1iZXItZG90JztcbiAgICAgIGxlZnQuYXBwZW5kQ2hpbGQoZG90KTtcblxuICAgICAgY29uc3QgbmFtZUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgbmFtZUVsLmNsYXNzTmFtZSA9ICdtZW1iZXItbmFtZSc7XG4gICAgICBuYW1lRWwudGV4dENvbnRlbnQgPSBtZW1iZXIubmFtZTtcbiAgICAgIGxlZnQuYXBwZW5kQ2hpbGQobmFtZUVsKTtcblxuICAgICAgaWYgKGlzTG9jYWwpIHtcbiAgICAgICAgY29uc3Qgc2VsZlRhZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgc2VsZlRhZy5jbGFzc05hbWUgPSAnYmFkZ2Utc2VsZic7XG4gICAgICAgIHNlbGZUYWcudGV4dENvbnRlbnQgPSAnKFRcdTAwRkEpJztcbiAgICAgICAgbGVmdC5hcHBlbmRDaGlsZChzZWxmVGFnKTtcbiAgICAgIH1cblxuICAgICAgaWYgKG1lbWJlci5yb2xlID09PSAnaG9zdCcpIHtcbiAgICAgICAgY29uc3QgaG9zdEJhZGdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBob3N0QmFkZ2UuY2xhc3NOYW1lID0gJ2JhZGdlLWhvc3QnO1xuICAgICAgICBob3N0QmFkZ2UudGV4dENvbnRlbnQgPSAnXHUyNjA1IEFuZml0cmlcdTAwRjNuJztcbiAgICAgICAgbGVmdC5hcHBlbmRDaGlsZChob3N0QmFkZ2UpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdGF0dXNQaWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3RhdHVzUGlsbC5jbGFzc05hbWUgPSBgc3RhdHVzLXBpbGwgJHttZW1iZXIucmVhZHkgPyAncmVhZHknIDogJ3dhaXRpbmcnfWA7XG4gICAgICBzdGF0dXNQaWxsLnRleHRDb250ZW50ID0gbWVtYmVyLnJlYWR5ID8gJ1x1MjcxMyBMaXN0bycgOiAnRXNwZXJhbmRvJztcblxuICAgICAgcm93LmFwcGVuZENoaWxkKGxlZnQpO1xuICAgICAgcm93LmFwcGVuZENoaWxkKHN0YXR1c1BpbGwpO1xuICAgICAgdGhpcy5sb2JieU1lbWJlckxpc3QuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgbG9jYWwgcmVhZHkgYnV0dG9uXG4gICAgY29uc3QgbG9jYWxNZW1iZXIgPSBtZW1iZXJzLmZpbmQoKG0pID0+IG0uaWQgPT09IGxvY2FsSWQpO1xuICAgIGNvbnN0IGxvY2FsUmVhZHkgPSBCb29sZWFuKGxvY2FsTWVtYmVyPy5yZWFkeSk7XG4gICAgdGhpcy5idG5Mb2JieVJlYWR5LmNsYXNzTGlzdC50b2dnbGUoJ2lzLXJlYWR5JywgbG9jYWxSZWFkeSk7XG4gICAgdGhpcy5idG5Mb2JieVJlYWR5LnRleHRDb250ZW50ID0gbG9jYWxSZWFkeSA/ICdcdTI3MTMgTGlzdG8nIDogJ01hcmNhciBMaXN0byc7XG5cbiAgICAvLyBVcGRhdGUgSG9zdCBTdGFydCBidXR0b25cbiAgICB0aGlzLmJ0bkxvYmJ5U3RhcnQuc3R5bGUuZGlzcGxheSA9IGlzSG9zdCA/ICdpbmxpbmUtYmxvY2snIDogJ25vbmUnO1xuICAgIHRoaXMuYnRuTG9iYnlTdGFydC5kaXNhYmxlZCA9ICFjYW5TdGFydDtcblxuICAgIC8vIENvbnRleHR1YWwgU3BhbmlzaCBzdGF0dXMgbWVzc2FnZVxuICAgIGNvbnN0IGFsbFJlYWR5ID0gdG90YWwgPj0gMiAmJiByZWFkeUNvdW50ID09PSB0b3RhbDtcbiAgICB0aGlzLmxvYmJ5U3RhdHVzLmNsYXNzTGlzdC50b2dnbGUoJ2FsbC1yZWFkeScsIGFsbFJlYWR5KTtcbiAgICBpZiAodG90YWwgPCAyKSB7XG4gICAgICB0aGlzLmxvYmJ5U3RhdHVzLnRleHRDb250ZW50ID0gaXNIb3N0XG4gICAgICAgID8gJ0NvbXBhcnRlIGVsIGNcdTAwRjNkaWdvIGRlIHNhbGEgY29uIHR1cyBhbWlnb3MuIFNlIG5lY2VzaXRhbiBhbCBtZW5vcyAyIGludGVncmFudGVzIHBhcmEgaW5pY2lhciBsYSBwYXJ0aWRhLidcbiAgICAgICAgOiBgQ29uZWN0YW5kbyBhIGxhIHNhbGEgJHtyb29tQ29kZX0uLi4gRXNwZXJhbmRvIHJlc3B1ZXN0YSBkZWwgYW5maXRyaVx1MDBGM24uYDtcbiAgICB9IGVsc2UgaWYgKCFhbGxSZWFkeSkge1xuICAgICAgaWYgKGlzSG9zdCkge1xuICAgICAgICB0aGlzLmxvYmJ5U3RhdHVzLnRleHRDb250ZW50ID0gYEVzcGVyYW5kbyBhIHF1ZSB0b2RvcyBtYXJxdWVuIFx1MDBBQkxpc3RvXHUwMEJCICgke3JlYWR5Q291bnR9LyR7dG90YWx9KSBwYXJhIGhhYmlsaXRhciBcdTAwQUJJbmljaWFyIFBhcnRpZGFcdTAwQkIuYDtcbiAgICAgIH0gZWxzZSBpZiAoIWxvY2FsUmVhZHkpIHtcbiAgICAgICAgdGhpcy5sb2JieVN0YXR1cy50ZXh0Q29udGVudCA9ICdQdWxzYSBcdTAwQUJNYXJjYXIgTGlzdG9cdTAwQkIgY3VhbmRvIGVzdFx1MDBFOXMgcHJlcGFyYWRvIHBhcmEgY29tZW56YXIgZWwgZHVlbG8uJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubG9iYnlTdGF0dXMudGV4dENvbnRlbnQgPSBgRXN0XHUwMEUxcyBsaXN0by4gRXNwZXJhbmRvIGEgbG9zIGRlbVx1MDBFMXMgaW50ZWdyYW50ZXMgKCR7cmVhZHlDb3VudH0vJHt0b3RhbH0pLi4uYDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2JieVN0YXR1cy50ZXh0Q29udGVudCA9IGlzSG9zdFxuICAgICAgICA/ICdcdTAwQTFUb2RvcyBsb3MgaW50ZWdyYW50ZXMgZXN0XHUwMEUxbiBsaXN0b3MhIFB1bHNhIFx1MDBBQkluaWNpYXIgUGFydGlkYVx1MDBCQiBwYXJhIGNvbWVuemFyLidcbiAgICAgICAgOiAnXHUwMEExVG9kb3MgZXN0XHUwMEUxbiBsaXN0b3MhIEVzcGVyYW5kbyBhIHF1ZSBlbCBhbmZpdHJpXHUwMEYzbiBpbmljaWUgbGEgcGFydGlkYS4uLic7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldENvcHlGZWVkYmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkNvcHlDb2RlLnRleHRDb250ZW50ID0gJ1x1MDBBMUNvcGlhZG8hJztcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmJ0bkNvcHlDb2RlLnRleHRDb250ZW50ID0gJ0NvcGlhciBDXHUwMEYzZGlnbyc7XG4gICAgfSwgMTUwMCk7XG4gIH1cblxuICBwdWJsaWMgaXNHdWlkZU9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuZ3VpZGVPcGVuO1xuICB9XG5cbiAgcHVibGljIHNldEd1aWRlT3BlbihvcGVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5ndWlkZU9wZW4gPSBvcGVuO1xuICAgIHRoaXMuZ3VpZGVNb2RhbC5zdHlsZS5kaXNwbGF5ID0gb3BlbiA/ICdmbGV4JyA6ICdub25lJztcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVHdWlkZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldEd1aWRlT3BlbighdGhpcy5ndWlkZU9wZW4pO1xuICAgIHJldHVybiB0aGlzLmd1aWRlT3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q2FsbG91dCh0ZXh0OiBzdHJpbmcsIGNvbG9ySGV4ID0gJyNmOGQ0ODMnKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsb3V0QmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmNhbGxvdXRCYW5uZXIuc3R5bGUuYm9yZGVyQ29sb3IgPSBjb2xvckhleDtcbiAgICB0aGlzLmNhbGxvdXRCYW5uZXIuc3R5bGUuY29sb3IgPSBjb2xvckhleDtcbiAgICB0aGlzLmNhbGxvdXRCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIGlmICh0aGlzLmNhbGxvdXRUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuY2FsbG91dFRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLmNhbGxvdXRUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsb3V0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9LCAxODUwKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoXG4gICAgcGxheWVyOiBGaWdodGVyU3RhdGUsXG4gICAgcml2YWw6IEZpZ2h0ZXJTdGF0ZSxcbiAgICBtb2RlOiBHYW1lTW9kZSxcbiAgICByb29tQ29kZTogc3RyaW5nIHwgbnVsbCxcbiAgICByb3VuZFRpbWU6IG51bWJlcixcbiAgICBzdGF0czogTWF0Y2hTdGF0cyxcbiAgICBwb2ludGVyTG9ja2VkOiBib29sZWFuLFxuICAgIGFpbWVkQXRSaXZhbDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLnBsYXllck5hbWVFbC50ZXh0Q29udGVudCA9IGAke3BsYXllci5uYW1lfSAoVFx1MDBGQSlgO1xuICAgIHRoaXMuaHBUZXh0LnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKHBsYXllci5ocCl9IC8gJHtwbGF5ZXIubWF4SHB9YDtcbiAgICB0aGlzLmhwQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgKHBsYXllci5ocCAvIHBsYXllci5tYXhIcCkgKiAxMDApfSVgO1xuXG4gICAgdGhpcy5zcGlyaXRUZXh0LnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihwbGF5ZXIuc3Bpcml0KX0gLyAke3BsYXllci5tYXhTcGlyaXR9YDtcbiAgICB0aGlzLnNwaXJpdEJhci5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIChwbGF5ZXIuc3Bpcml0IC8gcGxheWVyLm1heFNwaXJpdCkgKiAxMDApfSVgO1xuXG4gICAgdGhpcy5kYXNoU3RhdHVzLnRleHRDb250ZW50ID1cbiAgICAgIHBsYXllci5kYXNoQ29vbGRvd24gPD0gMFxuICAgICAgICA/ICdFdmFzaVx1MDBGM24gW1NoaWZ0XTogTGlzdGEnXG4gICAgICAgIDogYEV2YXNpXHUwMEYzbjogJHtwbGF5ZXIuZGFzaENvb2xkb3duLnRvRml4ZWQoMSl9c2A7XG4gICAgdGhpcy5jYW1IaW50LnRleHRDb250ZW50ID0gcG9pbnRlckxvY2tlZCA/ICdFc2M6IHNvbHRhciBjXHUwMEUxbWFyYScgOiAnQ2xpYzogZ2lyYXIgY1x1MDBFMW1hcmEnO1xuXG4gICAgdGhpcy5tb2RlTGFiZWwudGV4dENvbnRlbnQgPSBtb2RlID09PSAnYWknID8gJ1BSXHUwMEMxQ1RJQ0EnIDogYFNBTEEgJHtyb29tQ29kZSA/PyAnJ31gO1xuICAgIHRoaXMuc2NvcmVQbGF5ZXIudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdHMud2lucyk7XG4gICAgdGhpcy5zY29yZVJpdmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnJpdmFsV2lucyk7XG5cbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihNYXRoLm1heCgwLCByb3VuZFRpbWUpIC8gNjApO1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLmZsb29yKE1hdGgubWF4KDAsIHJvdW5kVGltZSkgJSA2MCk7XG4gICAgdGhpcy50aW1lckVsLnRleHRDb250ZW50ID0gYCR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MpLnBhZFN0YXJ0KDIsICcwJyl9YDtcblxuICAgIHRoaXMucml2YWxOYW1lLnRleHRDb250ZW50ID0gcml2YWwubmFtZTtcbiAgICB0aGlzLnJpdmFsSHBUZXh0LnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKHJpdmFsLmhwKX0gLyAke3JpdmFsLm1heEhwfWA7XG4gICAgdGhpcy5yaXZhbEhwQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgKHJpdmFsLmhwIC8gcml2YWwubWF4SHApICogMTAwKX0lYDtcblxuICAgIGlmIChyaXZhbC5zbG93VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnJpdmFsU3RhdHVzLnRleHRDb250ZW50ID0gJ0F0cmFwYWRvIGVuIFByaXNpXHUwMEYzbiBBY3VcdTAwRTF0aWNhJztcbiAgICB9IGVsc2UgaWYgKHJpdmFsLnNoaWVsZFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5yaXZhbFN0YXR1cy50ZXh0Q29udGVudCA9ICdQcm90ZWdpZG8gcG9yIE11cm8gUFx1MDBFOXRyZW8nO1xuICAgIH0gZWxzZSBpZiAocml2YWwuc2VhbFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucml2YWxTdGF0dXMudGV4dENvbnRlbnQgPSBgVGVqaWVuZG8gc2VsbG9zICgke3JpdmFsLnNlYWxRdWV1ZS5sZW5ndGh9KS4uLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucml2YWxTdGF0dXMudGV4dENvbnRlbnQgPSAnRW4gZ3VhcmRpYSc7XG4gICAgfVxuXG4gICAgdGhpcy5jcm9zc2hhaXIuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgYWltZWRBdFJpdmFsKTtcblxuICAgIC8vIFVwZGF0ZSBoYW5kIHNlYWwgc2xvdHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2VhbFNsb3RzW2ldO1xuICAgICAgY29uc3Qgc2lkID0gcGxheWVyLnNlYWxRdWV1ZVtpXTtcbiAgICAgIGlmIChzaWQpIHtcbiAgICAgICAgY29uc3QgZGVmID0gU0VBTFNbc2lkXTtcbiAgICAgICAgc2xvdC50ZXh0Q29udGVudCA9IGRlZi5nbHlwaDtcbiAgICAgICAgc2xvdC5zdHlsZS5ib3JkZXJDb2xvciA9IGRlZi5jb2xvcjtcbiAgICAgICAgc2xvdC5zdHlsZS5jb2xvciA9IGRlZi5jb2xvcjtcbiAgICAgICAgc2xvdC5jbGFzc0xpc3QuYWRkKCdmaWxsZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNsb3QudGV4dENvbnRlbnQgPSAnXHUwMEI3JztcbiAgICAgICAgc2xvdC5zdHlsZS5ib3JkZXJDb2xvciA9ICdyZ2JhKDIxMiwgMTc1LCAxMDYsIDAuMzgpJztcbiAgICAgICAgc2xvdC5zdHlsZS5jb2xvciA9ICcjN2U3MzYwJztcbiAgICAgICAgc2xvdC5jbGFzc0xpc3QucmVtb3ZlKCdmaWxsZWQnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMaXZlIHRlY2huaXF1ZSBtYXRjaCBwcmV2aWV3XG4gICAgY29uc3QgZXhhY3QgPSBmaW5kRXhhY3RUZWNobmlxdWUocGxheWVyLnNlYWxRdWV1ZSk7XG4gICAgY29uc3QgcHJlZml4ZXMgPSBmaW5kUHJlZml4VGVjaG5pcXVlcyhwbGF5ZXIuc2VhbFF1ZXVlKTtcblxuICAgIGlmIChleGFjdCkge1xuICAgICAgY29uc3QgZW5vdWdoID0gcGxheWVyLnNwaXJpdCA+PSBleGFjdC5zcGlyaXRDb3N0O1xuICAgICAgdGhpcy5zZWFsUHJldmlld05hbWUudGV4dENvbnRlbnQgPSBgJHtleGFjdC5uYW1lfSAoJHtleGFjdC5zcGlyaXRDb3N0fSBFU1ApYDtcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdOYW1lLnN0eWxlLmNvbG9yID0gZW5vdWdoID8gZXhhY3QuY29sb3IgOiAnI2Y4NzE3MSc7XG4gICAgICBjb25zdCBoYXNMb25nZXIgPSBwcmVmaXhlcy5zb21lKChwKSA9PiBwLnNlYWxzLmxlbmd0aCA+IHBsYXllci5zZWFsUXVldWUubGVuZ3RoKTtcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdIaW50LnRleHRDb250ZW50ID0gZW5vdWdoXG4gICAgICAgID8gaGFzTG9uZ2VyXG4gICAgICAgICAgPyAnQ2xpYyBEZXIgLyBFIHBhcmEgbGFuemFyIFx1MDBCNyBvIHNpZ3VlIHRlamllbmRvIERlZmluaXRpdmEnXG4gICAgICAgICAgOiAnXHUwMEExTGlzdGEhIFB1bHNhIENsaWMgRGVyIG8gRSBwYXJhIGxhbnphcidcbiAgICAgICAgOiAnRXNwXHUwMEVEcml0dSBpbnN1ZmljaWVudGUgXHUyMDE0IGVzcGVyYSByZWdlbmVyYWNpXHUwMEYzbic7XG4gICAgfSBlbHNlIGlmIChwbGF5ZXIuc2VhbFF1ZXVlLmxlbmd0aCA+IDAgJiYgcHJlZml4ZXMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgbmV4dE5hbWVzID0gcHJlZml4ZXMubWFwKChwKSA9PiBwLm5hbWUpLnNsaWNlKDAsIDIpLmpvaW4oJyAvICcpO1xuICAgICAgdGhpcy5zZWFsUHJldmlld05hbWUudGV4dENvbnRlbnQgPSBgVGVqaWVuZG86ICR7bmV4dE5hbWVzfWA7XG4gICAgICB0aGlzLnNlYWxQcmV2aWV3TmFtZS5zdHlsZS5jb2xvciA9ICcjZjhkNDgzJztcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdIaW50LnRleHRDb250ZW50ID0gJ0NvbnRpblx1MDBGQWEgbGEgc2VjdWVuY2lhIFx1MDBCNyBRIHBhcmEgY2FuY2VsYXInO1xuICAgIH0gZWxzZSBpZiAocGxheWVyLnNlYWxRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNlYWxQcmV2aWV3TmFtZS50ZXh0Q29udGVudCA9ICdDb21iaW5hY2lcdTAwRjNuIHNpbiBhcnRlIGNvbm9jaWRhJztcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdOYW1lLnN0eWxlLmNvbG9yID0gJyNmY2E1YTUnO1xuICAgICAgdGhpcy5zZWFsUHJldmlld0hpbnQudGV4dENvbnRlbnQgPSAnUHVsc2EgUSBwYXJhIHJlaW5pY2lhciBsb3Mgc2VsbG9zIFx1MDBCNyBIIHZlciBDXHUwMEYzZGljZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdOYW1lLnRleHRDb250ZW50ID0gJ1RlamUgMiBzZWxsb3MgKEJcdTAwRTFzaWNhKSBvIDQgKERlZmluaXRpdmEpJztcbiAgICAgIHRoaXMuc2VhbFByZXZpZXdOYW1lLnN0eWxlLmNvbG9yID0gJyNmNGVhZDUnO1xuICAgICAgdGhpcy5zZWFsUHJldmlld0hpbnQudGV4dENvbnRlbnQgPSAnRWo6IDFcdTIxOTIzIEJvbGEgXHUwMENEZ25lYSBcdTAwQjcgNVx1MjE5MjYgTXVybyBQXHUwMEU5dHJlbyBcdTAwQjcgSCBHdVx1MDBFRGEnO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZU92ZXIocGxheWVyV29uOiBib29sZWFuLCBzdGF0czogTWF0Y2hTdGF0cywgaW5QdnBSb29tOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5nYW1lb3ZlclRpdGxlLnRleHRDb250ZW50ID0gcGxheWVyV29uID8gJ1x1MDBBMVZJQ1RPUklBIScgOiAnREVSUk9UQSc7XG4gICAgdGhpcy5nYW1lb3ZlclRpdGxlLnN0eWxlLmNvbG9yID0gcGxheWVyV29uID8gJyNmOGQ0ODMnIDogJyNmODcxNzEnO1xuICAgIHRoaXMuZ2FtZW92ZXJTdWJ0aXRsZS50ZXh0Q29udGVudCA9IHBsYXllcldvblxuICAgICAgPyAnVHUgZG9taW5pbyBkZSBsb3Mgc2VsbG9zIGVsZW1lbnRhbGVzIGhhIHByZXZhbGVjaWRvIGVuIGxhcyBydWluYXMuJ1xuICAgICAgOiAnVHUgcml2YWwgdGUgaGEgc3VwZXJhZG8gZW4gZXN0ZSBkdWVsby4gXHUwMEExUHJlcFx1MDBFMXJhdGUgcGFyYSBsYSByZXZhbmNoYSEnO1xuICAgIHRoaXMuZ2FtZW92ZXJTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2PkRhXHUwMEYxbyBpbmZsaWdpZG88L2Rpdj48ZGl2IGNsYXNzPVwibW9ub1wiIHN0eWxlPVwidGV4dC1hbGlnbjpyaWdodDsgY29sb3I6I2ZiOTIzYztcIj4ke01hdGgucm91bmQoc3RhdHMuZGFtYWdlRGVhbHQpfTwvZGl2PlxuICAgICAgPGRpdj5UXHUwMEU5Y25pY2FzIGxhbnphZGFzPC9kaXY+PGRpdiBjbGFzcz1cIm1vbm9cIiBzdHlsZT1cInRleHQtYWxpZ246cmlnaHQ7IGNvbG9yOiMzOGJkZjg7XCI+JHtzdGF0cy50ZWNobmlxdWVzQ2FzdH08L2Rpdj5cbiAgICAgIDxkaXY+U2VsbG9zIHRlamlkb3M8L2Rpdj48ZGl2IGNsYXNzPVwibW9ub1wiIHN0eWxlPVwidGV4dC1hbGlnbjpyaWdodDsgY29sb3I6I2Y4ZDQ4MztcIj4ke3N0YXRzLnNlYWxzV292ZW59PC9kaXY+XG4gICAgICA8ZGl2Pk1hcmNhZG9yPC9kaXY+PGRpdiBjbGFzcz1cIm1vbm9cIiBzdHlsZT1cInRleHQtYWxpZ246cmlnaHQ7XCI+JHtzdGF0cy53aW5zfSBcdTIwMTQgJHtzdGF0cy5yaXZhbFdpbnN9PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmJ0bkdhbWVvdmVyTG9iYnkuc3R5bGUuZGlzcGxheSA9IGluUHZwUm9vbSA/ICdpbmxpbmUtYmxvY2snIDogJ25vbmUnO1xuICAgIHRoaXMuc2V0U2NyZWVuKCdnYW1lb3ZlcicpO1xuICB9XG59XG4iLCAiY29uc3QgbWVtb3J5U3RvcmUgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nPigpO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNhdmVkUHJvZmlsZSB7XG4gIHdpbnM6IG51bWJlcjtcbiAgbWF0Y2hlczogbnVtYmVyO1xuICBwbGF5ZXJOYW1lPzogc3RyaW5nO1xufVxuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdzb21icmFfc2VsbG9zX3Byb2ZpbGVfdjEnO1xuXG5leHBvcnQgZnVuY3Rpb24gc2FuaXRpemVQbGF5ZXJOYW1lKHJhdzogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHJhdy5yZXBsYWNlKC9cXHMrL2csICcgJykudHJpbSgpLnNsaWNlKDAsIDE4KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRGVmYXVsdFBsYXllck5hbWUoKTogc3RyaW5nIHtcbiAgY29uc3QgbnVtID0gTWF0aC5mbG9vcigxMCArIE1hdGgucmFuZG9tKCkgKiA4OSk7XG4gIHJldHVybiBgR3VlcnJlcm8gJHtudW19YDtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9maWxlKCk6IFByb21pc2U8U2F2ZWRQcm9maWxlPiB7XG4gIHRyeSB7XG4gICAgbGV0IHJhdzogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlPy5nZXRJdGVtKSB7XG4gICAgICByYXcgPSBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICB3aW5kb3cucGlsbG93Zm9ydC5zdG9yYWdlLmdldEl0ZW0oU1RPUkFHRV9LRVkpLFxuICAgICAgICBuZXcgUHJvbWlzZTxudWxsPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKG51bGwpLCA1MDApKSxcbiAgICAgIF0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0cnkge1xuICAgICAgICByYXcgPSB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oU1RPUkFHRV9LRVkpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhdyA9IG1lbW9yeVN0b3JlLmdldChTVE9SQUdFX0tFWSkgPz8gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHJhdykge1xuICAgICAgY29uc3QgcGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIFBhcnRpYWw8U2F2ZWRQcm9maWxlPjtcbiAgICAgIGNvbnN0IGNsZWFuTmFtZSA9IHR5cGVvZiBwYXJzZWQucGxheWVyTmFtZSA9PT0gJ3N0cmluZycgPyBzYW5pdGl6ZVBsYXllck5hbWUocGFyc2VkLnBsYXllck5hbWUpIDogJyc7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB3aW5zOiB0eXBlb2YgcGFyc2VkLndpbnMgPT09ICdudW1iZXInID8gcGFyc2VkLndpbnMgOiAwLFxuICAgICAgICBtYXRjaGVzOiB0eXBlb2YgcGFyc2VkLm1hdGNoZXMgPT09ICdudW1iZXInID8gcGFyc2VkLm1hdGNoZXMgOiAwLFxuICAgICAgICBwbGF5ZXJOYW1lOiBjbGVhbk5hbWUgfHwgdW5kZWZpbmVkLFxuICAgICAgfTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBzdG9yYWdlIHBhcnNlIGVycm9yc1xuICB9XG4gIHJldHVybiB7IHdpbnM6IDAsIG1hdGNoZXM6IDAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9maWxlKHByb2ZpbGU6IFNhdmVkUHJvZmlsZSk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkocHJvZmlsZSk7XG4gIG1lbW9yeVN0b3JlLnNldChTVE9SQUdFX0tFWSwgc2VyaWFsaXplZCk7XG4gIGlmICh3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZT8uc2V0SXRlbSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB3aW5kb3cucGlsbG93Zm9ydC5zdG9yYWdlLnNldEl0ZW0oU1RPUkFHRV9LRVksIHNlcmlhbGl6ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgd2luZG93LmxvY2FsU3RvcmFnZS5zZXRJdGVtKFNUT1JBR0VfS0VZLCBzZXJpYWxpemVkKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gU2FuZGJveGVkIGlmcmFtZSB3aXRob3V0IGxvY2FsU3RvcmFnZTsgbWVtb3J5U3RvcmUgYWxyZWFkeSB1cGRhdGVkXG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBVUEsS0FBQyxXQUFXO0FBRVY7QUFTQSxVQUFJQSxnQkFBZSxXQUFXO0FBQzVCLGFBQUssS0FBSztBQUFBLE1BQ1o7QUFDQSxNQUFBQSxjQUFhLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBS3ZCLE1BQU0sV0FBVztBQUNmLGNBQUksT0FBTyxRQUFRQztBQUduQixlQUFLLFdBQVc7QUFHaEIsZUFBSyxrQkFBa0IsQ0FBQztBQUN4QixlQUFLLGdCQUFnQjtBQUdyQixlQUFLLFVBQVUsQ0FBQztBQUNoQixlQUFLLFNBQVMsQ0FBQztBQUNmLGVBQUssU0FBUztBQUNkLGVBQUssVUFBVTtBQUNmLGVBQUssZ0JBQWdCO0FBQ3JCLGVBQUssYUFBYyxPQUFPLFdBQVcsZUFBZSxPQUFPLFlBQWEsT0FBTyxZQUFZO0FBRzNGLGVBQUssYUFBYTtBQUNsQixlQUFLLFVBQVU7QUFDZixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGNBQWM7QUFDbkIsZUFBSyxNQUFNO0FBR1gsZUFBSyxhQUFhO0FBR2xCLGVBQUssT0FBTztBQUVaLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLFFBQVEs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QUFRLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLE1BQU0sSUFBSSxLQUFLLFFBQVEsS0FBSyxPQUFPLENBQUMsRUFBRTtBQUFBLFFBQy9ELE9BQU8sRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxJQUFJLElBQUk7QUFBQSxRQUN2QyxPQUFPLEVBQUUsR0FBRyxLQUFLLE1BQU07QUFBQSxNQUN6QjtBQUFBLE1BQ0EsS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxRQUFRLENBQUM7QUFDeEQsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGVBQUssZUFBZSxRQUFRO0FBQUEsUUFDOUI7QUFDQSw0QkFBb0IsS0FBSyxXQUFXLEtBQUssUUFBUSxLQUFLLFFBQVEsUUFBUTtBQUN0RSw0QkFBb0IsS0FBSyxVQUFVLEtBQUssT0FBTyxLQUFLLFFBQVEsUUFBUTtBQUNwRSxhQUFLLGFBQWEsUUFBUTtBQUMxQixhQUFLLGdCQUFnQjtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxPQUFPLE1BQU07QUFDWCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsUUFBUSxNQUFNO0FBQ1osYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFBQSxNQUNBLGNBQWMsTUFBTSxLQUFLLGFBQWE7QUFBQSxNQUN0QyxtQkFBbUIsTUFBTSxLQUFLLGtCQUFrQjtBQUFBLE1BQ2hELGlCQUFpQixDQUFDLFNBQWlCLEtBQUssZ0JBQWdCLElBQUk7QUFBQSxNQUM1RCxtQkFBbUIsQ0FBQyxPQUFlO0FBQ2pDLGNBQU0sT0FBTyxXQUFXLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFO0FBQy9DLFlBQUksQ0FBQyxLQUFNLFFBQU87QUFDbEIsZUFBTyxLQUFLLG1CQUFtQixJQUFJO0FBQUEsTUFDckM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxPQUFPLElBQUksaUJBQWlCO0FBQ2xDLEtBQUssS0FBSyxFQUFFLE1BQU0sQ0FBQyxRQUFRO0FBQ3pCLFVBQVEsTUFBTSxvQ0FBb0MsR0FBRztBQUN2RCxDQUFDOyIsCiAgIm5hbWVzIjogWyJIb3dsZXJHbG9iYWwiLCAiSG93bGVyIiwgImUiLCAiaSIsICJIb3dsIiwgIlNvdW5kIiwgIlRIUkVFIiwgIlJBUElFUiIsICJUSFJFRSIsICJHTFRGTG9hZGVyIiwgIkdMVEZMb2FkZXIiLCAiVEhSRUUiXQp9Cg==
