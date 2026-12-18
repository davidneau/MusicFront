<template>
    <AuthPanel mode="connexion">
        <form class="ms-form" novalidate @submit.prevent="enter">
            <!-- arrivée depuis api.js quand la session n'a pas pu être renouvelée -->
            <p v-if="$route.query.session === 'expiree' && !error" class="ms-login__notice" role="status">
                Votre session a expiré : reconnectez-vous pour continuer.
            </p>

            <div class="ms-form__row">
                <label class="ms-form__label" for="identifiant">pseudo</label>
                <input
                    id="identifiant"
                    v-model="identifiant"
                    class="ms-field"
                    type="text"
                    autocomplete="username"
                    autocapitalize="none"
                    spellcheck="false"
                    :aria-invalid="error ? 'true' : null"
                    :aria-describedby="error ? 'login-error' : null"
                >
            </div>

            <div class="ms-form__row">
                <label class="ms-form__label" for="password">mot de passe</label>
                <input
                    id="password"
                    v-model="password"
                    class="ms-field"
                    type="password"
                    autocomplete="current-password"
                    :aria-invalid="error ? 'true' : null"
                    :aria-describedby="error ? 'login-error' : null"
                >
            </div>

            <p v-if="error" id="login-error" class="ms-form__error" role="alert">{{ error }}</p>

            <button class="ms-btn ms-btn--gel" type="submit" :disabled="pending">
                {{ pending ? "connexion…" : "se connecter" }}
            </button>
        </form>

        <template #after>
            <p class="ms-login__demo">
                Pour essayer le site : pseudo Test, mot de passe Test.
                <button type="button" class="ms-login__demo-fill" @click="fillDemo">remplir</button>
            </p>
        </template>
    </AuthPanel>
</template>


<script>
import { login, getProfile } from '../api';
import { useUserStore } from '@/stores/user'
import AuthPanel from '@/components/AuthPanel.vue'

export default ({
    name: "LoginPage",
    components: { AuthPanel },
    data(){
        return {
            userStore: useUserStore(),
            identifiant: "",
            password: "",
            error: "",
            pending: false
        }
    },
    methods: {
        enter(){
            const identifiant = this.identifiant.trim()
            if (!identifiant || !this.password) {
                this.error = "Renseignez votre pseudo et votre mot de passe."
                return
            }
            this.error = ""
            this.pending = true

            login(identifiant, this.password)
            .then(() => {
                return getProfile();
            })
            .then(() => {
                this.userStore.login()
                this.$router.push('home')
            })
            .catch(err => {
                console.error('Erreur:', err.response);
                this.error = this.errorMessage(err)
            })
            .finally(() => {
                this.pending = false
            });
        },
        // traduit la réponse du serveur en consigne pour l'utilisateur
        errorMessage(err){
            if (!err.response) return "Le serveur ne répond pas. Vérifiez votre connexion et réessayez."
            if (err.response.status === 401) return "Pseudo ou mot de passe incorrect."
            if (err.response.status === 403) return "Votre adresse e-mail n'est pas encore confirmée : ouvrez le lien reçu par e-mail, puis reconnectez-vous."
            return "La connexion a échoué. Réessayez dans un instant."
        },
        fillDemo(){
            this.identifiant = "Test"
            this.password = "Test"
            this.error = ""
        }
    },
    mounted(){
        if (localStorage.getItem('userConnected') == 'true') {
            this.$router.push('home')
        }
    }
})
</script>

<style scoped>
.ms-login__notice {
    padding-left: var(--ms-space-3);
    border-left: 3px solid var(--ms-magenta);
    color: var(--ms-white);
    font-size: var(--ms-fs-small);
}

.ms-login__demo {
    margin-top: var(--ms-space-5);
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}

.ms-login__demo-fill {
    padding: 2px 0;
    border: 0;
    background: none;
    color: var(--ms-white);
    font-size: inherit;
    font-weight: var(--ms-fw-bold);
    text-decoration: underline;
    text-decoration-color: var(--ms-magenta);
    text-underline-offset: 3px;
    cursor: pointer;
}

.ms-login__demo-fill:hover,
.ms-login__demo-fill:focus-visible {
    color: var(--ms-orange);
}
</style>
