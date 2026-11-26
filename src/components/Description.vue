<template>
  <!-- Paroles du titre en cours : affichées dans l'onglet « paroles » du lecteur (App) -->
  <div id="mainDescription" class="ms-desc">
    <div id="LyricsTab" class="ms-desc__panel">
      <div class="loaderLogo" id="logoDesc"></div>
      <div id="Lyrics" class="ms-desc__lyrics"></div>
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
            Artist: ""
        };
    },
    methods: {
        setLyrics() {
            getLyrics(this.Artist, this.Title)
            .then(async (response) => {
                document.getElementById("Lyrics").innerText = response.data
                document.getElementById("logoDesc").style.display = "none"
            })
            .catch(() => {
                // sans réponse, on arrête le chargement plutôt que de tourner indéfiniment
                document.getElementById("Lyrics").innerText = "Paroles introuvables pour ce titre."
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

.ms-desc__panel {
    position: relative;
    min-height: 80px;
}

.ms-desc__lyrics {
    max-width: 60ch;
    color: rgba(255, 255, 255, 0.82);
    font-size: 16px;
    line-height: 1.7;
}
</style>
