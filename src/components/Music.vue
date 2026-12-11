<template>
    <div class="ms-track">
        <button type="button" class="ms-track__main" @click="handleClick">
            <img class="ms-track__cover" :class="{ 'is-placeholder': isPlaceholder }" :src="cover" alt="" width="56" height="56" referrerpolicy="no-referrer" @error="broken = true">
            <span class="ms-track__text">
                <span class="ms-track__title">{{ title }}</span>
                <span class="ms-track__artist">{{ artist }}</span>
                <span v-if="album" class="ms-track__album">{{ album }}</span>
            </span>
        </button>
        <button v-if="btnATP" type="button" class="ms-btn-circle ms-btn-circle--sm" :aria-label="'Ajouter ' + title + ' à une playlist'" @click="open_amtp_popup_fct">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v14h-2z M5 11h14v2H5z"/></svg>
        </button>
    </div>
</template>

<script>
import { inject } from 'vue'
import { ON_ITEM_CLICK, OPEN_AMTP_POPUP, getMusic } from "@/api"

// pictogramme de note de musique, déjà renvoyé par le back quand un titre n'a pas de pochette
const PLACEHOLDER_IMG = 'https://upload.wikimedia.org/wikipedia/commons/9/97/Music_-_The_Noun_Project.svg'

export default ({
    setup(props) {
        const onItemClick = inject(ON_ITEM_CLICK)
        if (!onItemClick) throw new Error("onItemClick not injected!")
        let payload = {
            "from": props.from,
            "title": props.title,
            "artist": props.artist,
            "id": props.videoId,
            "id_clip": props.id_clip
        }

        const handleClick = () => onItemClick(payload)

        
        const open_amtp_popup = inject(OPEN_AMTP_POPUP)
        if (!open_amtp_popup) throw new Error("open_amtp_popup not injected!")
        // id à ajouter à une playlist : trackId (id_yt connu), sinon videoId ;
        // si aucun n'est connu (ex. suggestions avec videoId "none"), on le retrouve par titre/artiste
        const open_amtp_popup_fct = async () => {
            let id = props.trackId || props.videoId
            if (!id || id === "none") {
                const music = await getMusic(props.artist, props.title)
                id = music.data.id_yt
            }
            open_amtp_popup(id)
        }

        return { handleClick, open_amtp_popup_fct }
    },
    data(){
        return {
            broken: false   // l'image de la pochette n'a pas pu être chargée
        }
    },
    computed: {
        // pochette absente ou introuvable : le pictogramme à la place d'une image cassée
        cover() {
            return (!this.img || this.broken) ? PLACEHOLDER_IMG : this.img
        },
        isPlaceholder() {
            return this.cover === PLACEHOLDER_IMG
        }
    },
    watch: {
        img() {
            this.broken = false
        }
    },
    name: "divMusic",
    props: ["title", "artist", "album", "img", "videoId", "from", "id_clip", "btnATP", "trackId"]
});
</script>

<style scoped>
.ms-track {
    display: flex;
    align-items: center;
    gap: var(--ms-space-3);
    min-width: 0;
}

.ms-track__main {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--ms-space-3);
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
}

.ms-track__main:active {
    transform: scale(0.98);
}

.ms-track__cover {
    box-sizing: border-box; /* le pictogramme garde 56 px malgré sa marge intérieure : titres alignés */
    flex: none;
    width: 56px;
    height: 56px;
    object-fit: cover;
    background: var(--ms-surface);
}

.ms-track__cover.is-placeholder {
    padding: 12px;
    filter: invert(1);
    opacity: 0.6;
}

.ms-track__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.ms-track__title,
.ms-track__artist,
.ms-track__album {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ms-track__title {
    font-size: 16px;
    line-height: 1.25;
    transition: color var(--ms-dur-fast);
}

.ms-track__main:hover .ms-track__title {
    color: var(--ms-orange);
}

.ms-track__artist,
.ms-track__album {
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}
</style>
