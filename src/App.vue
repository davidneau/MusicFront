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
        <section id="divPlayer" class="ms-player" :class="'ms-player--' + playerState" aria-label="Lecture en cours">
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
                />
                <div class="ms-player__now">
                    <h1 class="ms-player__title">{{ nowPlaying.title }}</h1>
                    <p class="ms-player__artist">{{ nowPlaying.artist }}</p>
                </div>
            </div>

            <div class="ms-player__mini">
                <div class="ms-player__mini-text">
                    <p class="ms-player__mini-title">{{ nowPlaying.title }}</p>
                    <p class="ms-player__mini-artist">{{ nowPlaying.artist }}</p>
                </div>
                <button class="ms-btn-circle ms-btn-circle--sm" aria-label="Agrandir le lecteur" @click="agrandir">
                    <svg viewBox="0 0 24 24"><path d="M4 4h7v2H7.4l4.3 4.3-1.4 1.4L6 7.4V11H4zm16 16h-7v-2h3.6l-4.3-4.3 1.4-1.4 4.3 4.3V13h2z"/></svg>
                </button>
            </div>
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
                <Description
                    v-show="sideTab === 'paroles'"
                    id="player-panel-paroles"
                    class="ms-player__panel"
                    role="tabpanel"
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
import { getPlaylist2 } from './api';

export default {
    setup() {
        // 👇 récupérer l'instance du composant
        const instance = getCurrentInstance()
        // instance.proxy = le 'this' du composant
        const onItemClick = (payload) => {
            console.log("payload", payload)
            instance.proxy.playvideo(payload)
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
        enchainement_music: 0,
        showAddPlaylistPopup: false,
        music_id: "",
        playlistStore: usePlaylistStore(),
        playerState: "hidden", // hidden | full | mini
        nowPlaying: { title: "", artist: "" },
        sideTabs: ["paroles", "suggestions", "playlist"],
        sideTab: "paroles"
    }),
    methods: {
        openAddMusicToPlaylistPopup(music_id){
            this.playlistStore.musicIdToAdd = music_id
            this.showAddPlaylistPopup= true
            this.$nextTick(() => this.$refs.amtp?.focusFirst())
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
                    this.$refs.youtubePlayer.autoPlayCount = 0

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
                            this.enchainement_music += 1
                            if (this.enchainement_music == 10){
                                alert("êtes vous encore là?");
                                this.enchainement_music = 0;
                            }
                            console.log("reponse de GetSimilarTrack : ", response.data)
                            this.showPlayer()
                            //this.$refs.youtubePlayer.setVideoName(response.data.music["Title"] + " " + response.data.music["Artist"])
                            if (payload.id_clip && payload.id_clip != "Not found") this.playlist = [payload.id_clip]
                            else this.playlist = [payload.id]

                            if (response.data.Result.length != 0) {
                                response.data.Result.forEach(track => this.playlist.push(track.id_yt))
                            }

                            console.log("Playlist préchargée :", this.playlist)
                            this.$refs.youtubePlayer.autoPlayCount = 0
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
        reduire(){
            // un lecteur caché reste caché (ex. en quittant l'accueil sans musique)
            if (this.playerState !== "hidden") this.playerState = "mini"
        },
        close(){
            this.playerState = "hidden"
            this.$refs.youtubePlayer.player.pauseVideo()
        },
        logout(){
            this.$router.push('/')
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

        // changer de page réduit le lecteur en miniature
        this.$router.afterEach(() => this.reduire())

        await getPlaylist2()
        .then((response) => {
            console.log("pl", response.data.Playlist)
            this.playlistStore.playlists = response.data.Playlist
        })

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
    overflow: hidden;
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
    overflow-y: auto; /* filet de sécurité pour les écrans très bas */
}

.ms-player__now {
    display: none;
}

.ms-player--full .ms-player__now {
    display: block;
    margin-top: var(--ms-space-5);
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

.ms-player__tab:hover {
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
    color: rgba(255, 255, 255, 0.055);
    font-size: 19vw;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.05em;
    line-height: 0.8;
    text-transform: lowercase;
    white-space: nowrap;
    pointer-events: none;
}

/* miniature : tuile flottante en bas à droite */
.ms-player__mini {
    display: none;
}

.ms-player--mini {
    inset: auto var(--ms-gutter) var(--ms-space-4) auto;
    width: min(356px, calc(100% - 2 * var(--ms-gutter)));
    overflow: hidden;
    background: rgba(0, 0, 0, 0.88);
    border-top: 3px solid var(--ms-magenta);
    border-image: var(--ms-accent-gradient) 1;
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.8), 0 0 0 1px var(--ms-line);
}

.ms-player--mini :deep(.ms-yt__controls) {
    display: none;
}

.ms-player--mini > .ms-player__mini {
    display: flex;
    align-items: center;
    gap: var(--ms-space-3);
    padding: 10px 12px;
}

.ms-player__mini-text {
    flex: 1;
    min-width: 0;
}

.ms-player__mini-title,
.ms-player__mini-artist {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ms-player__mini-title {
    font-size: 14px;
    font-weight: var(--ms-fw-bold);
}

.ms-player__mini-artist {
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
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
