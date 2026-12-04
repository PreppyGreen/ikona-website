<script setup lang="ts">
useSeoMeta({ title: 'Your basket', robots: 'noindex, nofollow, noarchive' })

const { basket: basketState, packs, notice, busy, loaded, loadFailed, setQuantity, checkout } = useBasket()
const basket = computed(() => basketState.value)
</script>

<template>
  <article class="bg-ivory text-espresso" :data-basket-ready="loaded ? 'true' : 'false'">
    <div class="ikona-container ikona-basket-page">
      <header v-if="loaded && (loadFailed || basket.lines.length > 0)">
        <h1 class="ikona-h1 text-espresso">Your basket</h1>
        <p v-if="basket.lines.length > 0" class="ikona-small mt-2 text-ink-soft">{{ packs }}</p>
      </header>
      <BasketNotice v-if="loaded" :message="notice" />
      <div v-if="!loaded" class="invisible" inert aria-hidden="true">
        <BasketEmpty heading="page" />
      </div>
      <BasketEmpty v-else-if="!loadFailed && basket.lines.length === 0" heading="page" />
      <div v-else-if="loaded" class="ikona-basket-layout">
        <div>
          <BasketLineItem
            v-for="line in basket.lines"
            :key="line.id"
            :line="line"
            :busy="busy"
            @quantity="setQuantity"
            @remove="setQuantity($event, 0)"
          />
        </div>
        <div class="ikona-basket-aside">
          <h2 class="ikona-h3 text-espresso">Order summary</h2>
          <BasketSummary :basket="basket" :busy="busy" prominent @checkout="checkout" />
          <a class="ikona-text-link" href="/shop">Continue shopping</a>
        </div>
      </div>
    </div>
  </article>
</template>
