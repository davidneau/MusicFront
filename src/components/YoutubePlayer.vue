<template>
    <div class="ms-yt">
        <div class="ms-yt__screen">
            <div class="loaderLogo" id="logoPlayer" style="display: block;"></div>
            <!-- remplacé par l'iframe de l'API YouTube -->
            <div id="youtube-player"></div>
        </div>

        <div class="ms-yt__controls">
            <button class="ms-orb" aria-label="Titre précédent" @click="previous">
                <svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>
            </button>
            <!-- indispensable à la télécommande : la vidéo YouTube elle-même n'est pas atteignable -->
            <button ref="playButton" class="ms-orb" :aria-label="enLecture ? 'Mettre en pause' : 'Reprendre la lecture'" @click="togglePlay">
                <svg v-if="enLecture" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
                <svg v-else viewBox="0 0 24 24"><path d="M7 4.5v15L19.5 12z"/></svg>
            </button>
            <button class="ms-orb" aria-label="Titre suivant" @click="next">
                <svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>
            </button>
            <button class="ms-btn" @click="openAddToPlaylist">ajouter à une playlist</button>
            <button class="ms-btn ms-btn--quiet ms-yt__reduce" @click="$emit('reduire')">réduire</button>
        </div>

        <div v-if="showHumanPopup" class="ms-dialog" role="dialog" aria-labelledby="yt-pause-title">
            <h2 id="yt-pause-title" class="ms-dialog__title">toujours là ?</h2>
            <p class="ms-yt__dialog-text">La lecture est en pause.</p>
            <div class="ms-dialog__actions">
                <button ref="resumeButton" class="ms-btn ms-btn--accent" @click="resumeAfterHumanClick">reprendre la lecture</button>
            </div>
        </div>
        <audio style='visibility: hidden' id="player" controls></audio>
    </div>
</template>

<script>
import { getSimilarTrack, getMusicFromVideoID, enregistrerEcoute, OPEN_AMTP_POPUP } from '@/api';

// titres enchaînés sans action de l'utilisateur avant la pause « toujours là ? »
const TITRES_AVANT_PAUSE = 15

export default {
  name: "YoutubePlayer",
  props: ["device"],
  // même fenêtre « ajouter à une playlist » que le bouton + des morceaux (fournie par App)
  inject: {
    openAddMusicPopup: { from: OPEN_AMTP_POPUP }
  },
  data() {
    return {
        videoName: "",
        player: null,
        isAPIReady: false,
        playListCursor: 0,
        playList: [],
        videoIdCurrentlyPlayed: "",
        isTransitioning: false,
        watchdogTimer: null,
        endTimer: null, // ⬅️ timer pour le delay après la fin
        watchdogDelay: 6000,
        hasStarted: false,
        playlistLoaded: false,
        showHumanPopup: false,
        humanActionResolver: null,
        autoPlayCount: 0,
        lastPlaylistIndex: -1,
        lastVideoId: null,
        idClique: null,     // vidéo choisie par l'utilisateur en tête de la file (null : lancée sans clic)
        isPlaying: false,
        enLecture: false,   // état affiché par le bouton lecture / pause
        wasPlayingWhenHidden: false,
        backgroundResumeCount: 0,
        audio: new Audio()
    };
  },
  
  watch: {
    // « toujours là ? » : le bouton prend le focus, un appui sur OK suffit à relancer
    showHumanPopup(shown) {
        if (shown) this.$nextTick(() => this.$refs.resumeButton?.focus({ focusVisible: true }))
    }
  },

  mounted() {
    window.vueInstance = this;
    this.loadYouTubeAPI();

    /*this.audio.src='https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
    this.audio.lopp = true

    document.addEventListener("visibilitychange", async () => {
        if (document.visibilityState === "hidden") {

            // Arrêter YouTube
            this.player.pauseVideo();
            this.player.destroy();

            // Continuer avec l'audio natif
            try {
                await this.audio.play();
            } catch (e) {
                console.error(e);
            }
        }
    });*/
  },

  unmounted(){
  },

  methods: {
    handleVisibilityChange() {
        if (document.hidden) {
            this.wasPlayingWhenHidden = this.isPlaying;
        } else {
            if (this.wasPlayingWhenHidden) {
            this.wasPlayingWhenHidden = false;
            this.backgroundResumeCount = 0; // ← reset
            setTimeout(() => this.player?.playVideo(), 300);
            }
        }
    },

    // Ouvre la fenêtre « ajouter à une playlist » avec la vidéo en cours de lecture
    openAddToPlaylist(){
        if (!this.player) return
        const currentIndex = this.player.getPlaylistIndex?.();
        const playlist2 = this.player.getPlaylist?.() || [];
        const currentVideoId = playlist2[currentIndex] || this.player.getVideoData?.().video_id;
        if (!currentVideoId) return
        this.openAddMusicPopup(currentVideoId)
    },
    next(){
        this.player.nextVideo()
    },

    // À appeler juste avant de charger une nouvelle file : son premier titre sera vu comme
    // nouveau (même s'il était déjà en cours) et compté comme cliqué si idClique est donné.
    nouvelleFile(idClique = null) {
        this.idClique = idClique;
        this.lastPlaylistIndex = -1;
        this.lastVideoId = null;
        this.autoPlayCount = 0;
    },

    // Un titre démarre : écoute comptée (StatMusic et historique). Sans effet sur la lecture.
    compterEcoute(videoId) {
        if (!videoId) return;
        const clique = videoId === this.idClique;
        this.idClique = null;   // les titres suivants s'enchaînent sans clic
        enregistrerEcoute(videoId, clique).catch((err) => {
            console.warn("Écoute non enregistrée :", err?.response?.status || err);
        });
    },
    togglePlay(){
        if (!this.player?.playVideo) return
        if (this.enLecture) this.player.pauseVideo()
        else this.player.playVideo()
    },
    // le lecteur s'ouvre en grand : la télécommande arrive sur lecture / pause
    focusControls(){
        this.$refs.playButton?.focus({ focusVisible: true })
    },
    previous(){
        this.player.previousVideo()
    },
    waitForHumanClick() {
        return new Promise((resolve) => {
            this.humanActionResolver = resolve;
            this.showHumanPopup = true;
        });
    },

    resumeAfterHumanClick() {
        this.showHumanPopup = false;

        if (this.pendingHumanResume) {
            this.pendingHumanResume = false;
            this.player.playVideo();
        }
    },

    confirmHumanAction() {
        this.showHumanPopup = false;

        // Optionnel : log pour debug
        console.log("✅ Clic humain détecté");

        if (this.humanActionResolver) {
            this.humanActionResolver();
            this.humanActionResolver = null;
        }
    },
    loadYouTubeAPI() {
        if (window.YT && window.YT.Player) {
            this.onYouTubeIframeAPIReady();
        } else {
            const script = document.createElement('script');
            script.src = 'https://www.youtube.com/iframe_api';
            document.body.appendChild(script);
        }
    },

    onYouTubeIframeAPIReady() {
        if (window.YT && window.YT.Player) {
            this.isAPIReady = true;
            this.createPlayer();
        } else {
            console.error("L'API YouTube n'est pas encore prête.");
        }
    },

    createPlayer() {
      if (!this.isAPIReady) {
        console.error("L'API YouTube n'est pas encore prête.");
        return;
      }

      this.player = new window.YT.Player('youtube-player', {
        videoId: '',
        playerVars: {
            rel: 0,
            modestbranding: 1,
            controls: 1,
            autoplay: 1,
            origin: window.location.origin
        },
        events: {
          onStateChange: this.onPlayerStateChange,
          onError: this.onPlayerError
        }
      });
    },

    onPlayerError(event) {
      console.warn("Erreur YouTube :", event.data);
      clearTimeout(this.watchdogTimer);
      clearTimeout(this.endTimer);
      this.skipToNext();
    },

    skipToNext() {
      this.isTransitioning = false;
      clearTimeout(this.watchdogTimer);
      clearTimeout(this.endTimer);

      // Si on a encore une vidéo dans la playlist
      if (this.playList.length > 0 && this.playListCursor + 1 < this.playList.length) {
        this.playListCursor += 1;
        const music = this.playList[this.playListCursor];

        this.playNewVideo(
          music.id,
          `${music.Title || ""}`,
          "playlist",
          music.Title || "",
          music.Artist || "no Data"
        );
      } else {
        // Fin de playlist ou pas de playlist
        this.playList = [];
        this.playListCursor = 0;

        // Lance la logique auto (ta logique existante)
        this.$emit("playvideo", { from: "automatic" });
      }
    },

    async onPlayerStateChange(event) {
        // pour les décors du lecteur (égaliseur, halo) : en lecture ou non
        this.enLecture = event.data === window.YT.PlayerState.PLAYING;
        this.$emit('playstate', this.enLecture);

        switch (event.data) {
            case window.YT.PlayerState.PLAYING: {
                this.isPlaying = true;
                this.backgroundResumeCount = 0; // ← reset quand la lecture reprend vraiment

                const currentIndex = this.player.getPlaylistIndex?.();
                const playlist = this.player.getPlaylist?.() || [];
                const currentVideoId = playlist[currentIndex] || this.player.getVideoData?.().video_id;


                // Première vidéo
                if (this.lastPlaylistIndex === -1) {
                    this.lastPlaylistIndex = currentIndex;
                    this.lastVideoId = currentVideoId;
                    this.compterEcoute(currentVideoId);
                    let music = await getMusicFromVideoID(currentVideoId)
                    console.log(music)
                    this.$emit('descriptionUpdate', {"title": music.data['Title'], "artist": music.data["Artist"]});
                    return;
                }

                console.log(currentIndex)
                console.log(currentVideoId)
                console.log(this.lastPlaylistIndex)
                console.log(this.lastVideoId)
                // Nouvelle vidéo détectée
                if (
                    currentIndex !== this.lastPlaylistIndex ||
                    currentVideoId !== this.lastVideoId
                ) {
                    this.autoPlayCount++;
                    console.log("🎵 Changement de vidéo, compteur =", this.autoPlayCount);
                    this.compterEcoute(currentVideoId);

                    let music = await getMusicFromVideoID(currentVideoId)
                    console.log(music)
                    this.$emit('descriptionUpdate', {"title": music.data['Title'], "artist": music.data["Artist"]});

                    this.lastPlaylistIndex = currentIndex;
                    this.lastVideoId = currentVideoId;

                    if (this.autoPlayCount % TITRES_AVANT_PAUSE === 0) {
                        console.log("⏸ Pause pour interaction humaine");
                        this.pendingHumanResume = true;
                        this.player.pauseVideo();
                        this.showHumanPopup = true;
                        return;
                    }
                }

                break;
            }

            case window.YT.PlayerState.PAUSED: {
                break;
            }
            
            case window.YT.PlayerState.BUFFERING:
                console.log("Buffering...");
                break;

            case window.YT.PlayerState.CUED:
                console.log("Vidéo prête");
                break;
        }
    },

    setPlayList(playList) {
      this.playList = playList || [];
      this.playListCursor = 0; // ⬅️ reset important
      console.log("playList set to :", this.playList);
    },

    getVideoName() {
      return this.videoName;
    },

    setVideoName(videoName) {
      this.videoName = videoName;
    },

    playNewVideo(videoId, videoName = "", from, title = "", artist = "") {
      // CAS 2
      this.$emit('descriptionUpdate', { title, artist });

      if (!this.player) {
        console.error("Le lecteur YouTube n'est pas encore prêt.");
        return;
      }

      clearTimeout(this.watchdogTimer);
      clearTimeout(this.endTimer);
      this.hasStarted = false;

      console.log("id", videoId);

      // Si on ne vient pas d'une playlist, on vide la playlist
      if (from !== "playlist") {
        this.playList = [];
        this.playListCursor = 0;
      }

      // CAS 1 : lecture automatique sans ID → on récupère une vidéo similaire
      if (videoId === "") {
        console.log("Recherche similaire pour :", this.videoName);

        getSimilarTrack(this.videoName)
          .then((response) => {
            console.log("resp", response.data);

            title = response.data["Title"];
            artist = response.data["Artist"];
            const ytId = response.data["yt_id"];

            this.videoName = `${title} ${artist}`;
            this.videoIdCurrentlyPlayed = ytId;

            this.player.loadVideoById({
              videoId: ytId,
              startSeconds: 0
            });

            this.$emit('descriptionUpdate', { title, artist });
          })
          .catch((err) => {
            console.error("Erreur getSimilarTrack :", err);
          });

        return;
      }

      // CAS 2 : lecture normale avec ID direct
      this.videoIdCurrentlyPlayed = videoId;
      this.videoName = videoName;

      this.player.loadVideoById({
        videoId: videoId,
        startSeconds: 0
      });

      this.$emit('descriptionUpdate', { title, artist });
    }
  }
};

// Fonction globale appelée par l'API YouTube
window.onYouTubeIframeAPIReady = function () {
  if (window.vueInstance) {
    window.vueInstance.onYouTubeIframeAPIReady();
  }
};
</script>

<style scoped>
.ms-yt {
    position: relative;
}

/* écran 16:9 sur toute la largeur de sa colonne */
.ms-yt__screen {
    position: relative;
    width: 100%;
    min-height: 200px; /* minimum imposé par YouTube pour le lecteur intégré */
    aspect-ratio: 16 / 9;
    background: var(--ms-surface);
}

/* l'iframe est créée par YouTube, hors du scope du composant */
.ms-yt__screen :deep(#youtube-player) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
}

.ms-yt__controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ms-space-3);
    margin-top: var(--ms-space-4);
}

.ms-yt__reduce {
    margin-left: auto;
}

.ms-yt__dialog-text {
    color: var(--ms-text-dim);
}

#player[controls] {
    position: absolute;
    width: 0;
    height: 0;
}
</style>
