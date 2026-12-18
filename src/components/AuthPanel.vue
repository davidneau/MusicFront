<template>
    <!--
        Cadre commun des pages connexion et inscription.
        En tête « pivot » à la Zune : la page active en grand et en blanc,
        l'autre juste à côté, en gris, pour y passer d'un clic.
        Dessous, une tuile en verre de la même famille que le lecteur miniature.
    -->
    <div class="ms-auth">
        <section class="ms-auth__column" aria-labelledby="ms-auth-title">
            <header class="ms-auth__pivot">
                <h1 id="ms-auth-title" class="ms-auth__title">{{ pages[mode].label }}</h1>
                <router-link :to="pages[other].to" class="ms-auth__other">{{ pages[other].label }}</router-link>
            </header>

            <div class="ms-auth__card">
                <slot />
            </div>

            <slot name="after" />
        </section>
    </div>
</template>

<script>
export default {
    name: "AuthPanel",
    props: {
        // page affichée : "connexion" ou "inscription"
        mode: {
            type: String,
            required: true,
            validator: (value) => ["connexion", "inscription"].includes(value)
        }
    },
    data() {
        return {
            pages: {
                connexion: { label: "connexion", to: "/" },
                inscription: { label: "inscription", to: "/signin" }
            }
        }
    },
    computed: {
        other() {
            return this.mode === "connexion" ? "inscription" : "connexion"
        }
    }
}
</script>

<style scoped>
.ms-auth {
    box-sizing: border-box;
    display: flex;
    min-height: 100%;
    padding: var(--ms-space-5) var(--ms-gutter) var(--ms-space-7);
}

/* margin auto : centré quand il y a la place, défilable sinon */
.ms-auth__column {
    width: min(420px, 100%);
    margin: auto;
}

/* ---------- pivot ---------- */
.ms-auth__pivot {
    display: flex;
    align-items: baseline;
    gap: 28px;
    margin-bottom: var(--ms-space-5);
    white-space: nowrap;
}

.ms-auth__title,
.ms-auth__other {
    margin: 0;
    font-size: clamp(40px, 5vw, 56px);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.035em;
    line-height: 1.05;
}

.ms-auth__title {
    color: var(--ms-white);
}

.ms-auth__other {
    color: var(--ms-text-faint);
    text-decoration: none;
    transition: color var(--ms-dur);
}

.ms-auth__other:hover,
.ms-auth__other:focus-visible {
    color: rgba(255, 255, 255, 0.75);
}

/* ---------- tuile en verre ---------- */
.ms-auth__card {
    position: relative;
    box-sizing: border-box;
    padding: 28px 28px 30px;
    border: 1.5px solid transparent;
    border-radius: 22px;
    background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.05) 12%, transparent 26%) padding-box,
        linear-gradient(rgba(20, 4, 26, 0.82), rgba(20, 4, 26, 0.82)) padding-box,
        linear-gradient(135deg, #fff 0%, var(--ms-magenta) 22%, #8B2FC9 52%, var(--ms-orange) 82%, #FFD27A 100%) border-box;
    -webkit-backdrop-filter: blur(16px) saturate(1.4);
    backdrop-filter: blur(16px) saturate(1.4);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.5),
        0 0 30px rgba(236, 0, 140, 0.42),
        0 16px 50px rgba(247, 148, 29, 0.22),
        0 20px 44px rgba(0, 0, 0, 0.6);
}

/* étincelle posée sur le coin de la tuile, comme sur le lecteur */
.ms-auth__card::after {
    content: "";
    position: absolute;
    top: -15px;
    right: -13px;
    width: 30px;
    height: 30px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath fill='white' d='M20 0C21 14 26 19 40 20C26 21 21 26 20 40C19 26 14 21 0 20C14 19 19 14 20 0Z'/%3E%3C/svg%3E") center / contain no-repeat;
    filter: drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px var(--ms-magenta));
    pointer-events: none;
}

@media (max-width: 480px) {
    .ms-auth__pivot {
        gap: 18px;
    }

    .ms-auth__title,
    .ms-auth__other {
        font-size: 32px;
    }

    .ms-auth__card {
        padding: 22px 18px 24px;
    }
}
</style>
