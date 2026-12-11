<script setup lang="ts">
// 口令要求清单：满足项由灰变绿。
import { computed } from 'vue'
import { useI18n } from '#imports'
import { passwordChecks } from '~/utils/password'

const props = defineProps<{ password: string }>()
const { t } = useI18n()
const checks = computed(() => passwordChecks(props.password))
const items = computed(() => [
  { key: 'length', label: t('password.reqLength'), met: checks.value.length },
  { key: 'digit', label: t('password.reqDigit'), met: checks.value.digit },
  { key: 'case', label: t('password.reqCase'), met: checks.value.lowercase && checks.value.uppercase },
  { key: 'special', label: t('password.reqSpecial'), met: checks.value.special },
])
</script>

<template>
  <ul class="base-password-requirements">
    <li
      v-for="item in items"
      :key="item.key"
      class="base-password-requirements__item"
      :class="{ 'is-met': item.met }"
    >
      {{ item.label }}
    </li>
  </ul>
</template>

<style scoped>
.base-password-requirements {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.base-password-requirements__item {
  font-size: var(--text-xs);
  letter-spacing: var(--track-label);
  color: var(--fg-faint);
  transition: color var(--dur-ui) var(--ease-standard);
}

.base-password-requirements__item.is-met {
  color: var(--success);
}
</style>
