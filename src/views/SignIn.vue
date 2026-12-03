<template>
    <AuthPanel mode="inscription">
        <div v-if="created" class="ms-signup__done" role="status">
            <p class="ms-signup__done-title">compte créé</p>
            <p v-if="created.needsConfirmation">
                Un e-mail de confirmation vient d'être envoyé à <b>{{ created.email }}</b>.
                Ouvrez le lien qu'il contient, puis connectez-vous avec votre pseudo.
            </p>
            <p v-else>Votre compte est prêt : connectez-vous avec votre pseudo.</p>
            <router-link to="/" class="ms-btn ms-btn--gel">se connecter</router-link>
        </div>

        <form v-else class="ms-form" novalidate @submit.prevent="enter">
            <div v-for="field in fields" :key="field.name" class="ms-form__row">
                <label class="ms-form__label" :for="'signup-' + field.name">{{ field.label }}</label>
                <input
                    :id="'signup-' + field.name"
                    :ref="field.name"
                    v-model="form[field.name]"
                    class="ms-field"
                    :type="field.type"
                    :autocomplete="field.autocomplete"
                    :inputmode="field.inputmode"
                    autocapitalize="none"
                    spellcheck="false"
                    :aria-invalid="errors[field.name] ? 'true' : null"
                    :aria-describedby="errors[field.name] ? 'signup-' + field.name + '-error' : null"
                    @input="errors[field.name] = ''"
                >
                <p v-if="errors[field.name]" :id="'signup-' + field.name + '-error'" class="ms-form__error">{{ errors[field.name] }}</p>
            </div>

            <p v-if="formError" class="ms-form__error" role="alert">{{ formError }}</p>

            <button class="ms-btn ms-btn--gel" type="submit" :disabled="pending">
                {{ pending ? "création…" : "créer mon compte" }}
            </button>
        </form>
    </AuthPanel>
</template>


<script>
import { signInUser } from '../api';
import AuthPanel from '@/components/AuthPanel.vue'

// raisons renvoyées par le serveur quand le mot de passe est jugé trop faible
const WEAK_PASSWORD_REASONS = {
    length: "il est trop court",
    characters: "il doit mélanger minuscules, majuscules, chiffres et symboles",
    pwned: "il figure dans des fuites de données connues"
}

export default ({
    name: "SignInPage",
    components: { AuthPanel },
    data(){
        return {
            fields: [
                { name: "identifiant", label: "pseudo", type: "text", autocomplete: "username" },
                { name: "email", label: "adresse e-mail", type: "email", autocomplete: "email", inputmode: "email" },
                { name: "password", label: "mot de passe", type: "password", autocomplete: "new-password" },
                { name: "confirmation", label: "confirmer le mot de passe", type: "password", autocomplete: "new-password" }
            ],
            form: { identifiant: "", email: "", password: "", confirmation: "" },
            errors: {},
            formError: "",
            pending: false,
            created: null
        }
    },
    methods: {
        enter(){
            this.formError = ""
            if (!this.validate()) return

            const identifiant = this.form.identifiant.trim()
            const email = this.form.email.trim()
            this.pending = true

            signInUser(identifiant, this.form.password, email)
            .then((response) => {
                // sans jeton dans la réponse, le compte attend la confirmation de l'e-mail
                this.created = { email, needsConfirmation: !(response.data && response.data.access_token) }
            })
            .catch(err => {
                console.error('Erreur:', err.response);
                this.showServerError(err)
            })
            .finally(() => {
                this.pending = false
            });
        },
        validate(){
            const errors = {}
            const email = this.form.email.trim()

            if (!this.form.identifiant.trim()) errors.identifiant = "Choisissez un pseudo."

            if (!email) errors.email = "Indiquez votre adresse e-mail."
            else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Cette adresse e-mail n'est pas valide : vérifiez le @ et le domaine."

            if (!this.form.password) errors.password = "Choisissez un mot de passe."
            else if (this.form.confirmation !== this.form.password) errors.confirmation = "Les deux mots de passe ne correspondent pas."

            this.errors = errors
            this.focusFirstError()
            return Object.keys(errors).length === 0
        },
        // traduit la réponse du serveur en consigne, sous le champ concerné quand c'est possible
        showServerError(err){
            const response = err.response
            if (!response) {
                this.formError = "Le serveur ne répond pas. Vérifiez votre connexion et réessayez."
                return
            }

            const msg = (response.data && response.data.msg) || ""
            if (msg === "Identifiant déjà utilisé") {
                this.errors = { identifiant: "Ce pseudo est déjà pris : choisissez-en un autre." }
            } else if (msg === "Email déjà utilisé") {
                this.errors = { email: "Un compte existe déjà avec cette adresse : connectez-vous plutôt." }
            } else if (msg === "Mot de passe trop faible") {
                const reasons = (response.data.reasons || []).map(reason => WEAK_PASSWORD_REASONS[reason]).filter(Boolean)
                this.errors = {
                    password: reasons.length
                        ? "Mot de passe trop faible : " + reasons.join(", ") + "."
                        : "Mot de passe trop faible : choisissez-en un plus long et plus varié."
                }
            } else if (response.status === 429) {
                this.formError = "Trop de tentatives d'inscription. Réessayez dans quelques minutes."
            } else {
                this.formError = msg ? "Inscription refusée : " + msg : "L'inscription a échoué. Réessayez dans un instant."
            }
            this.focusFirstError()
        },
        focusFirstError(){
            const first = this.fields.find(field => this.errors[field.name])
            if (!first) return
            this.$nextTick(() => {
                const input = this.$refs[first.name]
                const element = Array.isArray(input) ? input[0] : input
                if (element) element.focus()
            })
        }
    }
})
</script>

<style scoped>
.ms-signup__done {
    display: flex;
    flex-direction: column;
    gap: var(--ms-space-4);
    color: var(--ms-text-dim);
}

.ms-signup__done b {
    color: var(--ms-white);
    font-weight: var(--ms-fw-bold);
    overflow-wrap: anywhere;
}

.ms-signup__done-title {
    color: var(--ms-white);
    font-size: 28px;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.03em;
    line-height: 1.1;
}

.ms-signup__done .ms-btn {
    margin-top: var(--ms-space-2);
    text-decoration: none;
}
</style>
