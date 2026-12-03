<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api, json } from '../lib/api'
import { session, logout } from '../lib/session'
const router = useRouter()
const form = reactive({ name: '', email: '', bio: '' })
const error = ref(''), notice = ref(''), busy = ref(false), loaded = ref(false)
const name = computed(() => session.user?.name || session.user?.username || 'Developer')
function populate(user) {
  session.user = user
  Object.assign(form, { name: user.name, email: user.email, bio: user.bio || '' })
}
onMounted(async () => {
  try { populate((await api('/profile')).user); loaded.value = true }
  catch (err) { error.value = err.message }
})
async function save() {
  error.value = ''; notice.value = ''; busy.value = true
  try { populate((await json('PUT', '/profile', { ...form })).user); notice.value = 'Profile updated successfully.' }
  catch (err) { error.value = err.message }
  finally { busy.value = false }
}
async function signOut() {
  error.value = ''
  try { await logout(); await router.replace('/login') }
  catch (err) { error.value = 'Logout failed. Please retry.' }
}
</script>
<template>
  <div class="stack">
    <header><p class="eyebrow">YOUR WORKSPACE</p><h1 class="page-title">Welcome, {{ name }}.</h1><p class="muted">Manage your personal information securely.</p></header>
    <section v-if="loaded" class="panel">
      <h2>My account</h2>
      <p><strong>Name:</strong> {{ session.user?.name }}</p>
      <p><strong>Email:</strong> {{ session.user?.email }}</p>
      <p class="bio"><strong>Bio:</strong> {{ session.user?.bio || 'Not provided' }}</p>
      <button class="btn" type="button" @click="signOut">Logout</button>
    </section>
    <section class="panel">
      <h2>Update profile</h2>
      <p class="muted">Your email and bio are encrypted in the database. A new email becomes your local login email.</p>
      <form @submit.prevent="save">
        <div class="field"><label for="account-name">Name</label><input id="account-name" v-model="form.name" required minlength="3" maxlength="50" autocomplete="name" /></div>
        <div class="field"><label for="account-email">Email</label><input id="account-email" v-model="form.email" type="email" required maxlength="254" autocomplete="email" /></div>
        <div class="field"><label for="account-bio">Bio</label><textarea id="account-bio" v-model="form.bio" maxlength="500" rows="5" aria-describedby="bio-help" /><small id="bio-help">{{ form.bio.length }}/500 · Letters, numbers, spaces and basic punctuation.</small></div>
        <button class="btn" :disabled="busy || !loaded">{{ busy ? 'Saving…' : 'Save changes' }}</button>
      </form>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="notice" class="success" role="status">{{ notice }}</p>
    </section>
    <div class="cards">
      <RouterLink class="panel" to="/profile"><h2>Portfolio →</h2><p>Edit your introduction and links.</p></RouterLink>
      <RouterLink class="panel" to="/skills"><h2>Skills →</h2><p>Organize your technologies.</p></RouterLink>
      <RouterLink class="panel" to="/projects"><h2>Projects →</h2><p>Document your work.</p></RouterLink>
      <RouterLink class="panel" to="/contact"><h2>Notes →</h2><p>Keep personal notes.</p></RouterLink>
    </div>
    <RouterLink v-if="session.user?.role === 'admin'" class="btn" to="/admin">Admin area</RouterLink>
  </div>
</template>
<style scoped>.panel {color:inherit;text-decoration:none} a.panel:hover {border-color:#6547ce} .bio {white-space:pre-wrap;overflow-wrap:anywhere} button:disabled {opacity:.6;cursor:not-allowed}</style>
