<template>
  <div class="account-layout">
    <SiteHeader>
      <template #tools>
        <LangSwitcher />
      </template>
    </SiteHeader>
    <main class="account-layout__main">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.account-layout {
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  padding-top: var(--header-h);
}

.account-layout__main {
  flex: 1;
  width: 100%;
  max-width: var(--page-max);
  margin-inline: auto;
  padding: var(--space-16) var(--page-pad) var(--space-10);
}
</style>
