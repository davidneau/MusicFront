<template>
    <div id="mainSuggestion" class="ms-sugg">
        <!-- Onglets -->
        <div class="ms-sugg__tabs" role="tablist">
            <button
                v-for="tab in tabs"
                :key="tab"
                role="tab"
                :aria-selected="activeTab === tab"
                :class="['ms-sugg__tab', { 'is-active': activeTab === tab }]"
                @click="activeTab = tab"
            >
                {{ tabLabels[tab] }}
            </button>
        </div>

        <!-- Contenu -->
        <div v-show="activeTab === 'Suggestion'" id="suggTab" class="ms-sugg__panel">
            <div class="loaderLogo" id="logoSugg"></div>
            <div v-for="music in listMusics" class="musicSugg" :key="music.Title">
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
        <div v-show="activeTab === 'Playlist'" id="playlistTab" class="ms-sugg__panel">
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
    data() {
        return {
            listMusics: [],
            listPlaylist: [],
            activeTab: "Suggestion",
            tabs: ['Suggestion', 'Playlist'], /* , 'Infos', 'Album', 'Concerts' */
            tabLabels: { Suggestion: 'suggestions', Playlist: 'playlist' }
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
            this.listMusics = []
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

.ms-sugg__tabs {
    display: flex;
    gap: 22px;
    margin-bottom: var(--ms-space-4);
}

.ms-sugg__tab {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ms-text-faint);
    font-size: var(--ms-fs-section);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.02em;
    cursor: pointer;
}

.ms-sugg__tab.is-active {
    color: var(--ms-white);
}

.ms-sugg__panel {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 80px;
}
</style>
