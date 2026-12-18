<template>
    <div class="ms-track">
        <button type="button" class="ms-track__main" :aria-busy="chargement" @click="handleClick">
            <span class="ms-track__media">
                <img class="ms-track__cover" :class="{ 'is-placeholder': isPlaceholder }" :src="cover" alt="" width="56" height="56" referrerpolicy="no-referrer" @error="broken = true">
                <span v-if="chargement" class="ms-track__loader" aria-hidden="true"></span>
            </span>
            <span class="ms-track__text">
                <span class="ms-track__title">{{ title }}</span>
                <span class="ms-track__artist">{{ artist }}</span>
                <span v-if="erreur" class="ms-track__error" role="status">Introuvable pour le moment</span>
                <span v-else-if="album" class="ms-track__album">{{ album }}</span>
            </span>
        </button>
        <button v-if="btnATP" type="button" class="ms-btn-circle ms-btn-circle--sm" :aria-label="'Ajouter ' + title + ' à une playlist'" @click="open_amtp_popup_fct">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v14h-2z M5 11h14v2H5z"/></svg>
        </button>
    </div>
</template>

<script>
import { inject, ref } from 'vue'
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

        // id "none" : le back doit d'abord trouver la vidéo (~1 s si elle n'est pas encore en base)
        const chargement = ref(false)
        const erreur = ref(false)
        let timerErreur = null

        const signalerErreur = () => {
            erreur.value = true
            clearTimeout(timerErreur)
            timerErreur = setTimeout(() => { erreur.value = false }, 4000)
        }

        // lance `action` avec le loader affiché ; `action` renvoie false si la musique est introuvable
        const avecChargement = async (action) => {
            if (chargement.value) return   // déjà en cours : on ignore le double clic
            chargement.value = true
            erreur.value = false
            try {
                if (await action() === false) signalerErreur()
            } catch (ex) {
                console.error(ex)
                signalerErreur()
            } finally {
                chargement.value = false
            }
        }

        // playvideo remplace payload.id par le vrai id : au clic suivant, plus d'attente
        const handleClick = () => {
            if (payload.id !== "none") return onItemClick(payload)
            return avecChargement(() => onItemClick(payload))
        }

        const open_amtp_popup = inject(OPEN_AMTP_POPUP)
        if (!open_amtp_popup) throw new Error("open_amtp_popup not injected!")
        // id à ajouter à une playlist : trackId (id_yt connu), sinon videoId ;
        // si aucun n'est connu (ex. suggestions avec videoId "none"), on le retrouve par titre/artiste
        const open_amtp_popup_fct = () => {
            const id = props.trackId || props.videoId
            if (id && id !== "none") return open_amtp_popup(id)
            return avecChargement(async () => {
                const music = await getMusic(props.artist, props.title)
                if (!music.data || !music.data.id_yt) return false
                open_amtp_popup(music.data.id_yt)
            })
        }

        return { handleClick, open_amtp_popup_fct, chargement, erreur }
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

.ms-track__main[aria-busy="true"] {
    cursor: progress;
}

/* pochette + loader superposé */
.ms-track__media {
    position: relative;
    flex: none;
    display: block;
    width: 56px;
    height: 56px;
}

.ms-track__loader {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgba(0, 0, 0, 0.6);
    /* apparaît après 150 ms : pas de clignotement quand la réponse est immédiate */
    animation: ms-track-appear var(--ms-dur-fast) 0.15s both;
}

/* même anneau que .loaderLogo (theme.css), à la taille d'une pochette */
.ms-track__loader::after {
    content: "";
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    border: 3px solid var(--ms-line);
    border-top-color: var(--ms-magenta);
    border-right-color: var(--ms-orange);
    border-radius: 50%;
    animation: ms-spin 0.8s linear infinite;
}

@keyframes ms-track-appear {
    from { opacity: 0; }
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

.ms-track__main:hover .ms-track__title,
.ms-track__main:focus-visible .ms-track__title {
    color: var(--ms-orange);
}

.ms-track__artist,
.ms-track__album {
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}

.ms-track__error {
    color: var(--ms-magenta);
    font-size: var(--ms-fs-small);
}
</style>
