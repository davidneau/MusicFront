<template>
  <div id="mainDescription" class="ms-desc">
    <h1 class="ms-desc__title">{{ Title }}</h1>
    <p class="ms-desc__artist">{{ Artist }}</p>

    <!-- Onglets -->
    <div class="ms-desc__tabs" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab"
        role="tab"
        :aria-selected="activeTab === tab"
        :class="['ms-desc__tab', { 'is-active': activeTab === tab }]"
        @click="activeTab = tab"
      >
        {{ tabLabels[tab] }}
      </button>
    </div>

    <!-- Contenu -->
    <div class="tabs-content">
        <div v-show="activeTab === 'Lyrics'" id="LyricsTab" class="ms-desc__panel">
            <div class="loaderLogo" id="logoDesc"></div>
            <div id="Lyrics" class="ms-desc__lyrics"></div>
        </div>
    </div>
  </div>
</template>
<script>
import { getLyrics } from '@/api';

export default {
    name: "DescriptionVideo",
    props: ['device'],
    data() {
        return {
            Title: "",
            Artist: "",
            activeTab: "Lyrics",
            tabs: ['Lyrics'], /* , 'Infos', 'Album', 'Concerts' */
            tabLabels: { Lyrics: 'paroles' }
        };
    },
    methods: {
        setLyrics() {
            getLyrics(this.Artist, this.Title)
            .then(async (response) => {
                document.getElementById("Lyrics").innerText = response.data
                document.getElementById("logoDesc").style.display = "none"
            })
        },
        fillDivSugg(list){
            this.$refs.suggDesc.fillDiv(list)
        }
    },
    mounted() {
    }
};

// Fonction globale fournie par YouTube qui est appelée quand l'API est prête
window.onYouTubeIframeAPIReady = function() {
  if (window.vueInstance) {
    window.vueInstance.onYouTubeIframeAPIReady(); // Appelle la méthode de l'instance Vue
  }
};
</script>

<style scoped>
.ms-desc {
    min-width: 0;
}

.ms-desc__title {
    margin: 0;
    font-size: var(--ms-fs-title);
    font-weight: var(--ms-fw-bold);
    letter-spacing: var(--ms-tracking-tight);
    line-height: 1.05;
}

.ms-desc__artist {
    margin-top: var(--ms-space-1);
    color: var(--ms-text-dim);
    font-size: 18px;
}

.ms-desc__tabs {
    display: flex;
    gap: 22px;
    margin-top: var(--ms-space-6);
}

.ms-desc__tab {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ms-text-faint);
    font-size: var(--ms-fs-section);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.02em;
    cursor: pointer;
}

.ms-desc__tab.is-active {
    color: var(--ms-white);
}

.ms-desc__panel {
    position: relative;
    min-height: 80px;
    margin-top: var(--ms-space-3);
}

.ms-desc__lyrics {
    max-width: 60ch;
    color: rgba(255, 255, 255, 0.8);
    font-size: 16px;
    line-height: 1.7;
}
</style>
