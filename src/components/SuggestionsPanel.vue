<template>
    <!-- Suggestions et playlist en cours : l'onglet affiché est choisi par App (prop tab) -->
    <div id="mainSuggestion" class="ms-sugg">
        <div v-show="tab !== 'playlist'" id="suggTab" class="ms-sugg__panel">
            <div class="loaderLogo" id="logoSugg"></div>
            <div v-for="music in listMusics" class="musicSugg" :key="music.id_yt || music.Title">
                <Music :title="music.Title"
                    :artist="music.Artist"
                    :img="music.Image"
                    videoId="none"
                    :trackId="music.id_yt"
                    btnATP="true"
                    from="search">
                </Music>
            </div>
        </div>
        <div v-show="tab === 'playlist'" id="playlistTab" class="ms-sugg__panel">
            <p v-if="!listPlaylist.length" class="ms-sugg__note">Aucune playlist en cours. Lancez-en une depuis la page playlists.</p>
            <div v-for="music in listPlaylist" class="musicSugg" :key="music.Title">
                <Music :title="music.Title"
                    :artist="music.Artist"
                    :img="music.Image"
                    videoId="none"
                    from="search">
                </Music>
            </div>
        </div>
    </div>
</template>

<script>
import Music from './Music.vue';

export default ({
    name: "SuggestionPanel",
    components: {
        Music
    },
    props: {
        tab: { type: String, default: "suggestions" } // suggestions | playlist
    },
    data() {
        return {
            listMusics: [],
            listPlaylist: []
        };
    },
    methods: {
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        },
        async fillDiv(list){
            this.listMusics = []
            console.log("fill suggestion div :", list)
            for (const music of list) {
                this.listMusics.push(music)
                await this.sleep(100)
                await this.$nextTick()
            }

            document.getElementById("logoSugg").style.display = "none"
        },
        async fillPlaylist(list){
            // repart d'une liste vide : sinon les playlists lancées s'accumulaient
            this.listPlaylist = []
            console.log("fill playlist div :", list)
            for (const music of list) {
                this.listPlaylist.push(music)
                await this.sleep(100)
                await this.$nextTick()
            }

            document.getElementById("logoSugg").style.display = "none"
        }
    }
});
</script>

<style scoped>
.ms-sugg {
    min-width: 0;
}

.ms-sugg__panel {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 80px;
}

.ms-sugg__note {
    color: var(--ms-text-dim);
}
</style>
