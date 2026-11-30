<script setup lang="ts">
import { computed, ref } from 'vue'
import { navigateTo, useI18n, useRuntimeConfig, useSeoMeta } from '#imports'
import { useSession } from '~/composables/useSession'

definePageMeta({ middleware: 'auth', layout: 'account' })

const { locale, t } = useI18n()
const apiBase = useRuntimeConfig().public.apiBase
const { logout, pending, user } = useSession()
const error = ref('')

const avatarUrl = computed(() => {
  const raw = user.value?.avatar_url
  if (!raw) return ''
  return raw.startsWith('/') ? `${apiBase}${raw}` : raw
})

const memberSince = computed(() => {
  if (!user.value) return ''
  return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' })
    .format(new Date(user.value.created_at))
})

async function onLogout() {
  error.value = ''
  if (await logout()) await navigateTo('/account/login')
  else error.value = t('account.logoutFailed')
}

useSeoMeta({ title: () => t('account.title') })
</script>

<template>
  <section class="account-page">
    <header class="account-page__head">
      <p class="account-page__eyebrow">{{ t('account.eyebrow') }}</p>
      <h1 class="account-page__title">{{ t('account.title') }}</h1>
      <p class="account-page__subtitle">{{ t('account.subtitle') }}</p>
    </header>

    <article v-if="user" class="account-card">
      <div class="account-card__identity">
        <img
          v-if="avatarUrl"
          class="account-card__avatar"
          :src="avatarUrl"
          :alt="t('account.avatarAlt', { username: user.username })"
          width="72"
          height="72"
        >
        <div>
          <h2 class="account-card__name">{{ user.username }}</h2>
          <p class="account-card__email">{{ user.email }}</p>
        </div>
      </div>

      <dl class="account-card__facts">
        <div>
          <dt>{{ t('account.memberSince') }}</dt>
          <dd>{{ memberSince }}</dd>
        </div>
        <div>
          <dt>{{ t('account.emailStatus') }}</dt>
          <dd>{{ user.email_verified ? t('account.emailVerified') : t('account.emailUnverified') }}</dd>
        </div>
      </dl>

      <p v-if="error" class="account-card__error" role="alert">{{ error }}</p>
      <BaseButton :disabled="pending" @click="onLogout">
        {{ pending ? t('api.working') : t('account.logout') }}
      </BaseButton>
    </article>
  </section>
</template>

<style scoped>
.account-page {
  width: 100%;
  max-width: 720px;
  margin-inline: auto;
}

.account-page__eyebrow {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--track-caps);
  text-transform: uppercase;
  color: var(--fg-faint);
}

.account-page__title {
  margin-top: var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  line-height: 1.05;
  letter-spacing: var(--track-tight);
}

.account-page__subtitle {
  margin-top: var(--space-3);
  color: var(--fg-muted);
}

.account-card {
  display: grid;
  gap: var(--space-6);
  margin-top: var(--space-10);
  padding: var(--space-6);
  border: 1px solid var(--line);
  background: var(--surface);
}

.account-card__identity {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.account-card__avatar {
  flex: none;
  object-fit: cover;
  border: 1px solid var(--line);
}

.account-card__name {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  letter-spacing: var(--track-tight);
}

.account-card__email {
  margin-top: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--track-mono);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}

.account-card__facts {
  display: grid;
  gap: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
}

.account-card__facts dt {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--track-caps);
  text-transform: uppercase;
  color: var(--fg-faint);
}

.account-card__facts dd {
  margin-top: var(--space-1);
  color: var(--fg);
}

.account-card__error {
  font-size: var(--text-xs);
  letter-spacing: var(--track-label);
  color: var(--error);
}
</style>
