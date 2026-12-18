<template>
  <div class="ms-app" :class="'ms-app--player-' + playerState">
    <BackgroundDecor :dimmed="playerState === 'full'" />
    <Banner ref="banner" @setSearchResult="setSearchResult" @switchUserConnected="switchUserConnected" :userConnected="userConnected"></Banner>
    <main class="ms-main">
        <!-- la clé relance l'animation « tourniquet » à chaque changement de page -->
        <div id="routerView" class="ms-view" :key="$route.name">
            <router-view @playvideo="playvideo"
                @logout="logout"
                @descriptionUpdate="descriptionUpdate"
                @changeplaylist="changeplaylist"
                @switchUserConnected="switchUserConnected"
                @reduire="reduire"
                @displayPlaylist="displayPlaylist"
                :device="device"
                v-slot="{ Component }">
                <component :is="Component" ref="rv" />
            </router-view>
        </div>

        <!-- lecteur : hidden (caché mais chargé), full (plein écran) ou mini (tuile flottante) -->
        <!-- en miniature, un clic n'importe où sur la tuile rouvre le lecteur en grand -->
        <section
            id="divPlayer"
            class="ms-player"
            :class="['ms-player--' + playerState, { 'is-playing': isPlaying }]"
            aria-label="Lecture en cours"
            @click="onPlayerClick"
        >
            <div class="ms-player__ghost" aria-hidden="true">{{ nowPlaying.artist }}</div>

            <!-- colonne principale : vidéo, commandes, titre -->
            <div class="ms-player__stage">
                <YoutubePlayer
                    ref="youtubePlayer"
                    id="player"
                    :device="device"
                    @playvideo="playvideo"
                    @close="close"
                    @reduire="reduire"
                    @agrandir="agrandir"
                    @descriptionUpdate="descriptionUpdate"
                    @playstate="isPlaying = $event"
                />
                <div class="ms-player__now">
                    <div class="ms-player__title-row">
                        <h1 class="ms-player__title">{{ nowPlaying.title }}</h1>
                        <span class="ms-eq ms-eq--lg" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                    </div>
                    <p class="ms-player__artist">{{ nowPlaying.artist }}</p>
                </div>
            </div>

            <!-- miniature : le titre qui défile, façon autoradio, et l'orbe pour agrandir -->
            <div class="ms-player__mini">
                <span class="ms-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                <p class="ms-player__marquee">
                    <span class="ms-player__marquee-track" :style="{ '--ms-marquee-dur': marqueeDuration }">
                        <span v-for="copy in 2" :key="copy" class="ms-player__marquee-copy" :aria-hidden="copy === 2 ? 'true' : null">
                            <b>{{ nowPlaying.title }}</b> {{ nowPlaying.artist }}<i aria-hidden="true">✦</i>
                        </span>
                    </span>
                </p>
                <button class="ms-orb ms-orb--sm" aria-label="Agrandir le lecteur" @click.stop="agrandir">
                    <svg viewBox="0 0 24 24"><path d="M4 4h7v2H7.4l4.3 4.3-1.4 1.4L6 7.4V11H4zm16 16h-7v-2h3.6l-4.3-4.3 1.4-1.4 4.3 4.3V13h2z"/></svg>
                </button>
            </div>

            <!-- gerbe d'étincelles quand la miniature se pose -->
            <span class="ms-player__sparks" aria-hidden="true">
                <svg
                    v-for="(spark, index) in landingSparks"
                    :key="index"
                    class="ms-player__spark"
                    :class="{ 'ms-player__spark--stay': spark.stay }"
                    :style="{ '--x': spark.x, '--y': spark.y, '--s': spark.s, '--d': spark.d }"
                    viewBox="0 0 40 40"
                ><path d="M20 0C21 14 26 19 40 20C26 21 21 26 20 40C19 26 14 21 0 20C14 19 19 14 20 0Z" /></svg>
            </span>
            <!-- colonne latérale : pivot paroles / suggestions / playlist, les paroles d'abord -->
            <div class="ms-player__side">
                <div class="ms-player__tabs" role="tablist" aria-label="Autour du titre en cours">
                    <button
                        v-for="tab in sideTabs"
                        :key="tab"
                        :id="'player-tab-' + tab"
                        role="tab"
                        :aria-selected="sideTab === tab"
                        :aria-controls="'player-panel-' + tab"
                        :class="['ms-player__tab', { 'is-active': sideTab === tab }]"
                        @click="sideTab = tab"
                    >{{ tab }}</button>
                </div>
                <!-- focalisable et data-remote-scroll : haut / bas font défiler les paroles à la télécommande -->
                <Description
                    v-show="sideTab === 'paroles'"
                    id="player-panel-paroles"
                    class="ms-player__panel"
                    role="tabpanel"
                    tabindex="0"
                    data-remote-scroll
                    aria-labelledby="player-tab-paroles"
                    :device="device"
                    ref="description"
                    @playvideo="playvideo"
                ></Description>
                <SuggestionsPanel
                    v-show="sideTab !== 'paroles'"
                    :id="'player-panel-' + sideTab"
                    class="ms-player__panel"
                    role="tabpanel"
                    :aria-labelledby="'player-tab-' + sideTab"
                    :tab="sideTab"
                    ref="sugg"
                    @playvideo="playvideo"
                ></SuggestionsPanel>
            </div>
        </section>
    </main>
    <AddMusicToPlaylistPopup v-show="showAddPlaylistPopup" @closePopup="closePopup" :music_id="music_id" ref="amtp"></AddMusicToPlaylistPopup>
  </div>
</template>

<script>
import YoutubePlayer from './components/YoutubePlayer.vue';
import Description from './components/Description.vue';
import Banner from './components/Banner.vue';
import SuggestionsPanel from './components/SuggestionsPanel.vue'
import { searchMusic, getMusic, ON_ITEM_CLICK, OPEN_AMTP_POPUP } from './api';
import { getSimilarTrack } from './api';
import { provide, getCurrentInstance  } from 'vue'
import AddMusicToPlaylistPopup from '@/components/AddMusicToPlaylistPopup.vue';
import BackgroundDecor from '@/components/BackgroundDecor.vue';
import { usePlaylistStore } from './stores/playlist.js';
import { installRemoteNavigation, restorePageFocus } from './remoteNavigation.js';

// noms des routes de connexion et d'inscription (router/index.js)
const AUTH_PAGES = ['Login', 'SignIn', 'SignUp']
// leurs adresses : « précédent » n'y ramène pas (on y serait aussitôt renvoyé vers l'accueil)
const AUTH_PATHS = ['/', '/signin', '/signup']

export default {
    setup() {
        // 👇 récupérer l'instance du composant
        const instance = getCurrentInstance()
        // instance.proxy = le 'this' du composant
        // renvoie la promesse de playvideo : Music.vue s'en sert pour afficher son loader
        const onItemClick = (payload) => {
            console.log("payload", payload)
            return instance.proxy.playvideo(payload)
        }
        provide(ON_ITEM_CLICK, onItemClick)

        const open_amtp_popup = (payload) => {
            instance.proxy.openAddMusicToPlaylistPopup(payload)
        }
        provide(OPEN_AMTP_POPUP, open_amtp_popup)
        return {}
    },
    name: 'App',
    components: {
        YoutubePlayer,
        Description,
        Banner,
        SuggestionsPanel,
        AddMusicToPlaylistPopup,
        BackgroundDecor
    },
    data: () => ({
        device: "",
        playlist: Array(),
        showAddPlaylistPopup: false,
        music_id: "",
        playlistStore: usePlaylistStore(),
        playerState: "hidden", // hidden | full | mini
        nowPlaying: { title: "", artist: "" },
        sideTabs: ["paroles", "suggestions", "playlist"],
        sideTab: "paroles",
        isPlaying: false,
        // positions autour de la tuile miniature, jamais par-dessus la vidéo
        landingSparks: [
            { x: '-14px', y: '-16px', s: '22px', d: '0.05s' },
            { x: '46%', y: '-22px', s: '14px', d: '0.18s' },
            { x: 'calc(100% - 4px)', y: '-20px', s: '26px', d: '0.1s', stay: true },
            { x: 'calc(100% - 2px)', y: '58%', s: '16px', d: '0.26s' },
            { x: '-18px', y: '72%', s: '13px', d: '0.32s' },
        ]
    }),
    watch: {
        // le focus suit le lecteur : il y entre quand il s'ouvre en grand (télécommande),
        // et revient sur la page quand il se réduit ou se ferme
        playerState(state, previous) {
            this.$nextTick(() => {
                const player = document.getElementById('divPlayer')
                if (state === 'full' && previous !== 'full') {
                    if (!player.contains(document.activeElement)) this.$refs.youtubePlayer?.focusControls()
                } else if (previous === 'full') {
                    restorePageFocus()
                }
            })
        }
    },
    computed: {
        // vitesse du défilement selon la longueur du texte
        marqueeDuration() {
            const length = (this.nowPlaying.title + this.nowPlaying.artist).length
            return Math.max(8, length * 0.4) + 's'
        }
    },
    methods: {
        openAddMusicToPlaylistPopup(music_id){
            this.playlistStore.musicIdToAdd = music_id
            this.showAddPlaylistPopup= true
            this.$nextTick(() => this.$refs.amtp?.focusFirst())
            // liste à jour à chaque ouverture : playlists créées depuis, ou sur un autre appareil
            this.playlistStore.load()
            .then(async () => {
                await this.$nextTick()
                // la liste vient d'arriver : focus sur la première playlist, si la fenêtre est encore ouverte
                if (this.showAddPlaylistPopup) this.$refs.amtp?.focusFirst()
            })
        },
        closePopup(){
            this.showAddPlaylistPopup = false
        },
        switchUserConnected(){
            this.$refs.banner.connectedUserBanner()
        },
        descriptionUpdate(payload){

            console.log("descriptionUpdate", payload)
            this.nowPlaying = { title: payload.title || "", artist: payload.artist || "" }
            this.$refs.description.Title = payload.title
            this.$refs.description.Artist = payload.artist
            this.$refs.description.setLyrics()
        },
        displayPlaylist(payload){
            this.$refs.sugg.fillPlaylist(payload.playlist)
        },
        async playvideo(payload){
            this.$refs.sugg.fillDiv([])
            document.getElementById("Lyrics").innerText = ""
            document.getElementById("logoDesc").style.display = "block"
            document.getElementById("logoSugg").style.display = "block"
            console.log("playvideo", payload)
            console.log(payload.id == "none")
            if (payload.id == "automatic" && this.playlist != []){
                return
            }
            if (payload.id == "none"){
                let music = await getMusic(payload.artist, payload.title)
                console.log("music", music)
                // le back n'a trouvé aucune vidéo ("Not in BDD") : rien à jouer
                if (!music.data || !music.data.id_yt) return false
                if (music.data.id_clip && music.data.id_clip != "Not found") payload.id = music.data.id_clip
                else payload.id = music.data.id_yt
            }
            if (payload.from == "search" || payload.from == "histo"){
                this.$refs.youtubePlayer.playlistLoaded = false
                this.showPlayer()
            }
            if (payload.from == "search" || payload.from == "histo" || payload.from == "suggestion"){
                this.agrandir()
            }
            if (payload.from == "search" || payload.from == "histo" || payload.from == "automatic" || payload.from == "playlist"){
                if (payload.playlist) {
                    console.log("play playlist")
                    // playlist mélangée : son premier titre n'a pas été choisi par un clic
                    this.$refs.youtubePlayer.nouvelleFile(null)

                    //shuffle
                    for (let i = payload.playlist.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [payload.playlist[i], payload.playlist[j]] = [payload.playlist[j], payload.playlist[i]];
                    }

                    this.showPlayer()
                    this.$refs.youtubePlayer.player.loadPlaylist(payload.playlist);
                    this.agrandir()
                } else {
                    let videoName = this.$refs.youtubePlayer.getVideoName()
                    console.log("video", videoName)
                    if (payload.from == "search" || payload.from == "histo") {
                        console.log("id", payload)
                        videoName = payload.title + " " + payload.artist
                        //this.$refs.youtubePlayer.playNewVideo(payload.id, videoName, payload.from, payload.title, payload.artist)
                        this.$refs.youtubePlayer.setVideoName(payload.title + " " + payload.artist)
                    }
                    getSimilarTrack({"videoName":videoName, "id_yt":payload.id, "Title": payload.title, "Artist":payload.artist})
                    .then(async (response) => {
                        console.log("getSimilarTrack : ", response.data)
                        if (!Object.keys(response.data).includes("Ex")){
                            console.log("reponse de GetSimilarTrack : ", response.data)
                            this.showPlayer()
                            //this.$refs.youtubePlayer.setVideoName(response.data.music["Title"] + " " + response.data.music["Artist"])
                            if (payload.id_clip && payload.id_clip != "Not found") this.playlist = [payload.id_clip]
                            else this.playlist = [payload.id]

                            if (response.data.Result.length != 0) {
                                response.data.Result.forEach(track => this.playlist.push(track.id_yt))
                            }

                            console.log("Playlist préchargée :", this.playlist)
                            // le titre cliqué (recherche, historique, suggestions) ouvre la file, les suggestions suivent
                            const clique = payload.from == "search" || payload.from == "histo"
                            this.$refs.youtubePlayer.nouvelleFile(clique ? this.playlist[0] : null)
                            this.$refs.youtubePlayer.player.loadPlaylist(this.playlist);

                            //payload.done()
                            if (response.data['Result'].lenght != 0) this.$refs.sugg.fillDiv(response.data['Result'])
                        }
                    })
                }
                console.log("getVideoName:", this.$refs.youtubePlayer.getVideoName())
            }
        },
        changeplaylist(payload){
            this.$refs.youtubePlayer.setPlayList(payload.playlist);
        },
        // Affiche le lecteur en plein écran s'il était caché (sinon garde son mode actuel)
        showPlayer(){
            if (this.playerState === "hidden") this.playerState = "full"
        },
        agrandir(){
            this.playerState = "full"
        },
        // en miniature, toute la tuile rouvre le lecteur ; les boutons gardent leur propre action
        // (sinon « réduire » passerait en miniature puis rouvrirait aussitôt)
        onPlayerClick(event){
            if (this.playerState === "mini" && !event.target.closest("button")) this.agrandir()
        },
        reduire(){
            // un lecteur caché reste caché (ex. en quittant l'accueil sans musique)
            if (this.playerState !== "hidden") this.playerState = "mini"
        },
        close(){
            this.playerState = "hidden"
            // le lecteur YouTube n'a ses commandes qu'une fois chargé
            this.$refs.youtubePlayer?.player?.pauseVideo?.()
        },
        logout(){
            this.$router.push('/')
        },
        // touche « précédent » de la télécommande (les fenêtres ouvertes sont fermées avant, par remoteNavigation)
        remoteBack(){
            if (this.playerState === "full") {
                this.reduire()
                return true
            }
            // la page gère elle-même son retour (ex. détail d'une playlist → toutes les playlists)
            if (this.$refs.rv?.onRemoteBack?.()) return true
            // page précédente de l'appli : vue-router garde son adresse dans history.state.back
            const previous = window.history.state?.back
            if (previous && !AUTH_PAGES.includes(this.$route.name) && !AUTH_PATHS.includes(previous.split('?')[0].toLowerCase())) {
                this.$router.back()
                return true
            }
            return false
        },
        setSearchResult(list){
            this.$refs.rv.setSearchResult(list)
        },
        async search(fillDivSearch) {
            console.log("a")
            try {
                this.loading = true
                document.getElementById("loaderLogo").style.display = "block"
                document.getElementById("home").style.display = "none"
                document.getElementById("searchResult").style.display = "flex"
                document.getElementById("searchResult").innerHTML = ""
                let musicVideos = await searchMusic(this.$refs.searchInput.value)
                .then(response =>{
                    // Afficher les résultats
                    console.log('Résultats de la recherche :', response.data);

                    document.getElementById("loaderLogo").style.display = "none"
                    //this.$refs.youtubePlayer.setPlayList(response.data);
                    

                    if (fillDivSearch){
                        response.data.forEach(item => {
                            let div = document.createElement("div")
                            div.id = item.id
                            div.className = "searchOneResult"

                            div.onclick = async() => {
                                console.log("clic")
                                
                                let music = await getMusic(item["artist"], item["title"])
                                
                                console.log(music)
                                this.$emit('playvideo', {"id": music.data["id_yt"], "from": "search", "title": music.data["Title"], "artist": music.data["Artist"]})
                                
                                document.getElementsByTagName("body")[0].style.overflow = "hidden"
                                document.getElementById("player").style.display = "block"
                                if (this.device == "Mobile") {
                                    document.getElementById("divPlayer").style.display = "block"
                                    document.getElementById("divPlayer").classList.add("playerMiniatureMobile")
                                    document.getElementById("player").classList.add("playerMiniature")
                                }
                                else{
                                    document.getElementById("divPlayer").style.display = "flex"
                                    document.getElementById("divPlayer").classList.remove("playerMiniature")
                                    document.getElementById("divPlayer").classList.remove("playerMiniatureMobile")
                                }
                                document.getElementById("divPlayer").style.visibility = "visible"
                                document.getElementById("player").style.visibility = "visible"
                            }

                            let img = document.createElement("img")
                            img.src = item["img"]
                            div.appendChild(img)

                            let divDesc = document.createElement("div")
                            divDesc.className = "divDesc"

                            if (Object.keys(item).includes('title')){
                                let title = document.createElement("h2")
                                title.textContent = item["title"]
                                
                                let artist = document.createElement("h2")
                                artist.textContent = item["artist"]
                                
                                let album = document.createElement("h2")
                                album.textContent = item["album"]

                                divDesc.appendChild(title)
                                divDesc.appendChild(artist)
                                divDesc.appendChild(album)
                            } else {
                                let h2 = document.createElement("h2")
                                h2.textContent = item["titre"]

                                divDesc.appendChild(h2)
                            }

                            div.appendChild(divDesc)

                            document.getElementById("searchResult").appendChild(div)
                        });
                        this.loading = false
                    }
                })
                return musicVideos
            } catch (error) {
                console.error('Erreur lors de la recherche YouTube :', error);
            }
        },
    },
    async mounted(){        
        /* localStorage.setItem('userConnected', false);
        this.$refs.banner.userConnected = false */
        let largeurEcran = window.innerWidth || document.documentElement.clientWidth;

        console.log(largeurEcran)
        if (largeurEcran > 428) this.device = "Desktop"
        else this.device = "Mobile"

        // télécommande : flèches, Entrée, précédent
        installRemoteNavigation({
            onBack: () => this.remoteBack(),
            contentSelector: '.ms-player--full, #routerView',
            playerSelector: '#divPlayer'
        })

        // changer de page réduit le lecteur en miniature ;
        // sur la connexion et l'inscription, pas de lecteur : la musique s'arrête
        this.$router.afterEach((to) => {
            if (AUTH_PAGES.includes(to.name)) this.close()
            else this.reduire()
        })

        /* await getPlaylist()
        .then((response) => {
            console.log("pl", response.data.Playlist)
            this.playlistStore.playlists = response.data.Playlist
        })
 */
        localStorage.setItem('device', this.device)

        console.log("device : ", this.device)
        console.log("user connected : ", this.$refs.banner.userConnected)
    }
}
</script>

<style scoped>
/* ---------- structure : bandeau en haut, contenu en dessous ---------- */
.ms-app {
    display: grid;
    grid-template-columns: minmax(0, 1fr); /* jamais plus large que l'écran */
    grid-template-rows: auto minmax(0, 1fr);
    height: 100vh;
    height: 100dvh;
}

/* au-dessus du décor d'arrière-plan (BackgroundDecor, z-index 0) */
.ms-main {
    position: relative;
    z-index: 1;
    min-height: 0;
    container-type: size; /* le lecteur plein écran se dimensionne sur cette zone */
}

.ms-view {
    box-sizing: border-box;
    height: 100%;
    overflow-y: auto;
    animation: ms-turnstile var(--ms-dur-slow) var(--ms-ease);
}

/* laisse de la place sous le contenu pour la tuile du lecteur */
.ms-app--player-mini .ms-view {
    padding-bottom: 300px;
}

@keyframes ms-turnstile {
    from { opacity: 0; transform: translateX(60px); }
    to { opacity: 1; transform: none; }
}

/* ---------- lecteur ---------- */
.ms-player {
    position: absolute;
    inset: 0;
    z-index: 50;
    overflow: hidden; /* le lecteur caché ne doit pas agrandir la page */
}

/* plein écran : la page en dessous disparaît, le voile est porté par le décor
   (il couvre aussi le bandeau, donc pas de cassure entre les deux) */
.ms-app--player-full .ms-view {
    visibility: hidden;
}

/* caché mais toujours chargé : l'iframe YouTube doit rester dans la page */
.ms-player--hidden {
    visibility: hidden;
    pointer-events: none;
}

/* plein écran : vidéo et titre à gauche, pivot paroles / suggestions / playlist à droite.
   Tout tient dans l'écran ; seule la colonne de droite défile. */
.ms-player--full {
    --ms-player-below: 176px; /* hauteur des commandes et du titre sous la vidéo */
    --ms-side-min: clamp(320px, 28vw, 420px);
    /* largeur de la vidéo : ce qui reste à côté de la colonne latérale,
       sans dépasser ce que permet la hauteur de l'écran en 16:9 */
    --ms-stage-w: min(
        100cqw - 2 * var(--ms-gutter) - var(--ms-space-7) - var(--ms-side-min),
        (100cqh - var(--ms-space-1) - var(--ms-space-5) - var(--ms-player-below)) * 16 / 9
    );
    display: grid;
    /* la colonne latérale récupère toute la place que la vidéo n'utilise pas */
    grid-template-columns: max(320px, var(--ms-stage-w)) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: var(--ms-space-7);
    padding: var(--ms-space-1) var(--ms-gutter) var(--ms-space-5);
    overflow: visible; /* le halo de la vidéo déborde sans être coupé net */
}

.ms-player--full > :not(.ms-player__ghost) {
    position: relative;
    z-index: 1;
}

.ms-player__stage {
    min-width: 0;
}

.ms-player--full > .ms-player__stage {
    min-height: 0;
}

/* halo coloré derrière la vidéo, jamais par-dessus : il respire pendant la lecture */
.ms-player--full :deep(.ms-yt__screen::before) {
    content: "";
    position: absolute;
    inset: 10% -4% -8%;
    z-index: -1;
    background:
        radial-gradient(ellipse at 12% 30%, rgba(236, 0, 140, 0.85), transparent 62%),
        radial-gradient(ellipse at 90% 80%, rgba(247, 148, 29, 0.75), transparent 60%),
        radial-gradient(ellipse at 85% 15%, rgba(139, 47, 201, 0.7), transparent 55%);
    filter: blur(50px);
    opacity: 0.55;
    animation: ms-glow-breathe 4.5s ease-in-out infinite alternate;
    animation-play-state: paused;
    pointer-events: none;
}

.ms-player--full.is-playing :deep(.ms-yt__screen::before) {
    animation-play-state: running;
}

@keyframes ms-glow-breathe {
    from { opacity: 0.4; transform: scale(0.97); }
    to { opacity: 0.85; transform: scale(1.04); }
}

/* étincelle qui scintille au coin de la vidéo, à l'extérieur du cadre */
.ms-player--full :deep(.ms-yt__screen::after) {
    content: "";
    position: absolute;
    top: -32px;
    right: -32px;
    width: 26px;
    height: 26px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath fill='white' d='M20 0C21 14 26 19 40 20C26 21 21 26 20 40C19 26 14 21 0 20C14 19 19 14 20 0Z'/%3E%3C/svg%3E") center / contain no-repeat;
    filter: drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px var(--ms-magenta));
    animation: ms-spark-twinkle 3.4s ease-in-out infinite;
    pointer-events: none;
}

.ms-player__now {
    display: none;
}

.ms-player--full .ms-player__now {
    display: block;
    margin-top: var(--ms-space-5);
}

.ms-player__title-row {
    display: flex;
    align-items: center;
    gap: var(--ms-space-4);
    min-width: 0;
}

.ms-player__title-row .ms-player__title {
    min-width: 0;
}

.ms-player__title {
    margin: 0;
    overflow: hidden;
    font-size: var(--ms-fs-title);
    font-weight: var(--ms-fw-bold);
    letter-spacing: var(--ms-tracking-tight);
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ms-player__artist {
    margin-top: var(--ms-space-1);
    overflow: hidden;
    color: var(--ms-text-dim);
    font-size: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ms-player__side {
    display: none;
}

.ms-player--full > .ms-player__side {
    display: flex;
    flex-direction: column;
    min-height: 0;
}

.ms-player__tabs {
    display: flex;
    flex: none;
    gap: 20px;
    margin-bottom: var(--ms-space-4);
}

.ms-player__tab {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ms-text-faint);
    font-size: clamp(20px, 1.75vw, 26px);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.02em;
    cursor: pointer;
    transition: color var(--ms-dur);
}

.ms-player__tab:hover,
.ms-player__tab:focus-visible {
    color: rgba(255, 255, 255, 0.75);
}

.ms-player__tab.is-active {
    color: var(--ms-white);
}

/* le contenu de l'onglet défile seul, et s'efface en bas au lieu d'être coupé net */
.ms-player__panel {
    flex: 1;
    min-height: 0;
    padding: 0 var(--ms-space-3) var(--ms-space-7) 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 48px), transparent);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 48px), transparent);
}

/* nom de l'artiste en géant, en fond */
.ms-player__ghost {
    display: none;
}

.ms-player--full > .ms-player__ghost {
    display: block;
    position: absolute;
    left: -1vw;
    bottom: -3vw;
    z-index: 0;
    color: transparent;
    background: linear-gradient(100deg, rgba(236, 0, 140, 0.2), rgba(139, 47, 201, 0.14) 45%, rgba(247, 148, 29, 0.17));
    -webkit-background-clip: text;
    background-clip: text;
    font-size: 19vw;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.05em;
    line-height: 0.8;
    text-transform: lowercase;
    white-space: nowrap;
    pointer-events: none;
}

/* ---------- miniature : une bulle de verre posée dans le coin ---------- */
.ms-player__mini,
.ms-player__sparks {
    display: none;
}

.ms-player--mini {
    inset: auto var(--ms-gutter) var(--ms-space-5) auto;
    box-sizing: border-box;
    width: min(374px, calc(100% - 2 * var(--ms-gutter)));
    padding: 8px 8px 0;
    overflow: visible;
    border: 1.5px solid transparent;
    border-radius: 20px;
    background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.06) 14%, transparent 30%) padding-box,
        linear-gradient(rgba(20, 4, 26, 0.84), rgba(20, 4, 26, 0.84)) padding-box,
        linear-gradient(135deg, #fff 0%, var(--ms-magenta) 22%, #8B2FC9 52%, var(--ms-orange) 82%, #FFD27A 100%) border-box;
    -webkit-backdrop-filter: blur(14px) saturate(1.4);
    backdrop-filter: blur(14px) saturate(1.4);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.55),
        0 0 26px rgba(236, 0, 140, 0.5),
        0 14px 46px rgba(247, 148, 29, 0.28),
        0 18px 40px rgba(0, 0, 0, 0.65);
    cursor: pointer;
    animation: ms-mini-land 0.75s ease-out both;
}

/* atterrissage : la tuile arrive en glissant, rebondit et se pose */
@keyframes ms-mini-land {
    0% { opacity: 0; transform: translate3d(-60px, -90px, 0) scale(0.6) rotate(-4deg); }
    55% { opacity: 1; transform: translate3d(0, 8px, 0) scale(1.03) rotate(0.6deg); }
    75% { transform: translate3d(0, -3px, 0) scale(0.99); }
    100% { opacity: 1; transform: none; }
}

/* la vidéo ne reçoit plus la souris : les boutons YouTube (volume, réglages…) ne s'affichent pas au survol */
.ms-player--mini :deep(#youtube-player) {
    pointer-events: none;
}

.ms-player--mini :deep(.ms-yt__screen) {
    overflow: hidden;
    border-radius: 12px;
}

.ms-player--mini :deep(.ms-yt__controls) {
    display: none;
}

.ms-player--mini > .ms-player__mini {
    display: flex;
    align-items: center;
    gap: var(--ms-space-3);
    height: 48px;
    padding: 0 0 0 6px;
}

/* titre et artiste qui défilent en boucle, comme sur un autoradio */
.ms-player__marquee {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 14px;
    white-space: nowrap;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 12px, #000 calc(100% - 20px), transparent);
    mask-image: linear-gradient(90deg, transparent, #000 12px, #000 calc(100% - 20px), transparent);
}

.ms-player__marquee-track {
    display: inline-flex;
    animation: ms-marquee var(--ms-marquee-dur, 12s) linear infinite;
    animation-play-state: paused;
}

.ms-player__marquee-copy {
    flex: none;
    color: var(--ms-text-dim);
}

.ms-player__marquee-copy b {
    color: var(--ms-white);
    font-weight: var(--ms-fw-bold);
}

.ms-player__marquee-copy i {
    display: inline-block;
    margin: 0 14px;
    color: var(--ms-orange);
    font-style: normal;
    text-shadow: 0 0 8px var(--ms-magenta);
}

@keyframes ms-marquee {
    to { transform: translateX(-50%); }
}

/* égaliseur décoratif : il danse pendant la lecture et se fige en pause (il ne suit pas le son) */
.ms-eq {
    flex: none;
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 16px;
}

.ms-eq i {
    width: 3px;
    height: 100%;
    border-radius: 1px;
    background: linear-gradient(to top, var(--ms-magenta), var(--ms-orange) 70%, #FFD27A);
    box-shadow: 0 0 6px rgba(236, 0, 140, 0.6);
    transform: scaleY(0.3);
    transform-origin: bottom;
    animation: ms-eq-bounce 0.9s ease-in-out infinite alternate;
    animation-play-state: paused;
}

.ms-eq i:nth-child(2) { animation-duration: 0.7s; animation-delay: -0.3s; }
.ms-eq i:nth-child(3) { animation-duration: 1.1s; animation-delay: -0.6s; }
.ms-eq i:nth-child(4) { animation-duration: 0.8s; animation-delay: -0.15s; }

.ms-eq--lg {
    gap: 3px;
    height: 26px;
}

.ms-eq--lg i {
    width: 5px;
}

/* tout s'anime pendant la lecture, tout se fige en pause */
.is-playing .ms-eq i,
.is-playing .ms-player__marquee-track {
    animation-play-state: running;
}

@keyframes ms-eq-bounce {
    0% { transform: scaleY(0.2); }
    50% { transform: scaleY(1); }
    100% { transform: scaleY(0.45); }
}

/* gerbe d'étincelles à l'atterrissage ; l'une reste et scintille */
.ms-player--mini > .ms-player__sparks {
    display: block;
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
}

.ms-player__spark {
    position: absolute;
    left: var(--x);
    top: var(--y);
    width: var(--s);
    height: var(--s);
    fill: #fff;
    filter: drop-shadow(0 0 3px #fff) drop-shadow(0 0 10px var(--ms-magenta));
    opacity: 0;
    animation: ms-spark-pop 1s ease-out var(--d) both;
}

.ms-player__spark--stay {
    animation:
        ms-spark-pop 1s ease-out var(--d) both,
        ms-spark-twinkle 3.4s ease-in-out 1.2s infinite;
}

@keyframes ms-spark-pop {
    0% { opacity: 0; transform: scale(0) rotate(0deg); }
    35% { opacity: 1; transform: scale(1.2) rotate(35deg); }
    100% { opacity: 0; transform: scale(0.2) rotate(90deg); }
}

@keyframes ms-spark-twinkle {
    0%, 100% { opacity: 0.25; transform: scale(0.5) rotate(0deg); }
    50% { opacity: 1; transform: scale(1) rotate(45deg); }
}

/* ---------- mobile : une seule colonne qui défile ---------- */
@media (max-width: 900px) {
    .ms-player--full {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto;
        gap: var(--ms-space-6);
        padding-top: 0;
        overflow-x: hidden;
        overflow-y: auto;
    }

    /* ici les blocs gardent leur hauteur naturelle : c'est le lecteur entier qui défile */
    .ms-player--full > .ms-player__stage,
    .ms-player--full > .ms-player__side {
        min-height: auto;
        overflow: visible;
    }

    .ms-player__title {
        white-space: normal;
    }

    .ms-player--full :deep(.ms-yt__screen::after) {
        display: none;
    }

    .ms-player__panel {
        flex: none;
        padding: 0;
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
    }

    .ms-player--mini {
        inset: auto var(--ms-gutter) var(--ms-space-3);
        width: auto;
    }
}
</style>
