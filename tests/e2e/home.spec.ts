import { expect, test } from '@playwright/test'

test('homepage is usable on a phone and with a keyboard', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('/__devtools/embedded.js')) {
      errors.push(message.text())
    }
  })

  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
  await expect(page.getByRole('heading', { level: 1, name: 'Where hair becomes iconic.' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Where hair becomes iconic.' }).getByText('Discover a new era of hair.')).toBeVisible()
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)
  await expect(page.locator('a[href="/shop"]')).toHaveCount(2)
  await expect(page.locator('a[href^="/products/"]')).toHaveCount(0)
  await expect(page.locator('a[href^="/basket"]')).toHaveCount(0)
  await expect(page.locator('a[href="/journal"]')).not.toHaveCount(0)
  await expect(page.locator('a[href="/account"]')).not.toHaveCount(0)
  await expect(page.locator('a[href="/account/login?return=%2F"]')).toHaveCount(3)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  await page.setViewportSize({ width: 1440, height: 900 })
  const hero = page.locator('#hero-heading')
  await page.evaluate(() => document.fonts.load('italic 300 64px Montserrat'))
  const heroLines = await hero.locator('.ikona-hero-line').evaluateAll(lines => lines.map(line => line.getBoundingClientRect().top))
  expect(heroLines[1]).toBeGreaterThan((heroLines[0] ?? 0) + 8)
  expect(await hero.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
  const heroIntro = page.locator('.ikona-hero-intro')
  expect(await heroIntro.evaluate(element => {
    const style = getComputedStyle(element)
    return { family: style.fontFamily, weight: style.fontWeight, size: style.fontSize, leading: style.lineHeight }
  })).toMatchObject({ weight: '300', size: '20px', leading: '32px' })
  expect(await heroIntro.evaluate(element => getComputedStyle(element).fontFamily)).toContain('Montserrat')
  const collections = page.locator('#collections')
  await expect(collections.getByRole('heading', { name: 'Genius Wefts' })).toBeVisible()
  await expect(collections.getByText('View collection')).toHaveCount(3)
  await expect(collections.locator('a')).toHaveCount(3)
  const collectionCard = collections.locator('.ikona-collection-card').first()
  await collectionCard.hover()
  await expect.poll(() => collectionCard.evaluate((element) => {
    const image = element.querySelector('img')
    const title = element.querySelector('.ikona-product-title')
    const action = element.querySelector('.ikona-collection-action')
    const arrow = element.querySelector('.ikona-collection-action-arrow')
    return {
      image: image ? getComputedStyle(image).transform : '',
      title: title ? getComputedStyle(title).color : '',
      action: action ? getComputedStyle(action).textDecorationLine : '',
      arrow: arrow ? getComputedStyle(arrow).transform : '',
    }
  })).toEqual({
    image: 'matrix(1.035, 0, 0, 1.035, 0, 0)',
    title: 'rgb(64, 13, 24)',
    action: 'underline',
    arrow: 'matrix(1, 0, 0, 1, 4, 0)',
  })

  const journal = page.locator('#journal')
  await expect(journal.getByText('Expert advice, beauty inspiration and the art of exceptional hair.')).toBeVisible()
  await expect(journal.getByText('Extension guides')).toBeVisible()
  await expect(journal.getByRole('heading', { name: 'Wefts, nanos or tapes: which extensions are right for you?' })).toBeVisible()
  await expect(journal.getByRole('link', { name: 'Explore the journal' })).toHaveAttribute('href', '/journal')
  await expect(journal.locator('.ikona-article-card')).toHaveCount(3)
  await expect(journal.locator('.ikona-article-card').nth(0)).toHaveAttribute('href', '/journal/choosing-a-method')
  await expect(journal.locator('.ikona-article-card').nth(1)).toHaveAttribute('href', '/journal/finding-your-shade')
  await expect(journal.locator('.ikona-article-card').nth(2)).toHaveAttribute('href', '/journal/caring-for-extensions')
  const introBox = await journal.getByText('Expert advice, beauty inspiration and the art of exceptional hair.').boundingBox()
  const exploreBox = await journal.getByText('Explore the journal').boundingBox()
  expect(exploreBox!.x).toBeGreaterThan((introBox?.x ?? 0) + (introBox?.width ?? 0) - 8)
  const actionBottoms = await journal.locator('.ikona-article-action').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().bottom))
  expect(Math.max(...actionBottoms) - Math.min(...actionBottoms)).toBeLessThan(2)
  const card = journal.locator('.ikona-article-card').first()
  await card.hover()
  await expect.poll(() => card.evaluate((element) => {
    const image = element.querySelector('img')
    const title = element.querySelector('.ikona-article-title')
    const arrow = element.querySelector('.ikona-article-action-arrow')
    const action = element.querySelector('.ikona-article-action')
    return {
      image: image ? getComputedStyle(image).transform : '',
      title: title ? getComputedStyle(title).color : '',
      arrow: arrow ? getComputedStyle(arrow).transform : '',
      action: action ? getComputedStyle(action).textDecorationLine : '',
    }
  })).toEqual({
    image: 'matrix(1.035, 0, 0, 1.035, 0, 0)',
    title: 'rgb(64, 13, 24)',
    arrow: 'matrix(1, 0, 0, 1, 4, 0)',
    action: 'underline',
  })

  await page.setViewportSize({ width: 768, height: 1024 })
  expect(await hero.locator('.ikona-hero-accent').evaluate(element => getComputedStyle(element).display)).toBe('inline')
  const tabletLines = await hero.locator('.ikona-hero-line').evaluateAll(lines => lines.map(line => line.getBoundingClientRect().top))
  expect(tabletLines[1]).toBeGreaterThan((tabletLines[0] ?? 0) + 8)
  expect(await hero.locator('.ikona-hero-line').nth(1).evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const tops = [...range.getClientRects()].map(rect => rect.top)
    return Math.max(...tops) - Math.min(...tops)
  })).toBeLessThan(8)

  await page.setViewportSize({ width: 320, height: 700 })
  const narrowLines = await hero.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const tops = [...range.getClientRects()].map(rect => rect.top).sort((a, b) => a - b)
    const lines = []
    for (const top of tops) {
      if (lines.length === 0 || top - lines[lines.length - 1] > 8) lines.push(top)
    }
    return lines
  })
  expect(narrowLines).toHaveLength(3)
  expect(await hero.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
  expect(await heroIntro.evaluate((element) => {
    const style = getComputedStyle(element)
    return { size: style.fontSize, leading: style.lineHeight }
  })).toEqual({ size: '17px', leading: '25.5px' })

  await page.setViewportSize({ width: 390, height: 844 })
  const thumbnail = await collections.locator('.ikona-collection-media img').first().boundingBox()
  expect(thumbnail!.width).toBeGreaterThan(116)
  expect(thumbnail!.width).toBeLessThan(124)
  expect(await hero.locator('.ikona-hero-line').first().evaluate(element => getComputedStyle(element).display)).toBe('block')
  expect(await hero.locator('.ikona-hero-accent').evaluate(element => getComputedStyle(element).display)).toBe('block')
  expect(await hero.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
  const mobileExplore = await journal.getByText('Explore the journal').boundingBox()
  const lastCard = await journal.locator('.ikona-article-card').last().boundingBox()
  expect(mobileExplore!.y).toBeGreaterThan((lastCard?.y ?? 0) + (lastCard?.height ?? 0) - 1)
  const header = page.locator('.ikona-header')
  const headerBar = header.locator('.ikona-container')
  const headerBasket = headerBar.getByRole('button', { name: 'Basket' })
  await expect(headerBar.getByRole('button', { name: 'Search' })).toBeVisible()
  await expect(headerBar.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await expect(headerBar.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/account/login?return=%2F')
  await expect(headerBasket).toBeVisible()
  await expect(header.getByRole('button', { name: 'Open menu' })).toBeVisible()
  await headerBasket.click()
  const basketDrawer = page.getByRole('dialog', { name: 'Your basket' })
  await expect(basketDrawer).toBeVisible()
  await expect(basketDrawer.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible()
  await expect(basketDrawer.getByText('Discover the IKONA collection and find your perfect shade, length and application method.')).toBeVisible()
  await expect(basketDrawer.getByRole('link', { name: 'Explore the collection' })).toBeVisible()
  await basketDrawer.getByRole('button', { name: 'Close' }).click()
  await expect(basketDrawer).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  const mobileNav = page.getByRole('navigation', { name: 'Mobile' })
  await expect(mobileNav).toBeVisible()
  await expect(mobileNav.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(mobileNav.getByRole('link', { name: 'Sign in', exact: true })).toHaveAttribute('href', '/account/login?return=%2F')
  await expect(mobileNav.getByRole('button', { name: 'Search' })).toHaveCount(0)
  await expect(mobileNav.getByRole('button', { name: 'Basket' })).toHaveCount(0)
  const storyBox = await mobileNav.getByRole('link', { name: 'Our story' }).boundingBox()
  const accountBox = await mobileNav.getByRole('link', { name: 'Sign in', exact: true }).boundingBox()
  expect(accountBox!.y).toBeGreaterThan((storyBox?.y ?? 0) + (storyBox?.height ?? 0) - 1)
  await expect(headerBasket).toBeVisible()
  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden()
  const utility = await headerBar.getByRole('button', { name: 'Search' }).evaluate((element) => {
    const icon = element.querySelector('.ikona-icon')
    const iconBox = icon?.getBoundingClientRect()
    const buttonBox = element.getBoundingClientRect()
    return {
      icon: Math.round(iconBox?.width ?? 0),
      button: Math.round(Math.min(buttonBox.width, buttonBox.height)),
    }
  })
  expect(utility.icon).toBe(30)
  expect(utility.button).toBeGreaterThanOrEqual(44)
  const shadeNames = page.locator('#shade-match .ikona-shade-name')
  await expect(shadeNames).toHaveCount(6)
  const shadeReadability = await shadeNames.evaluateAll(elements => elements.map((element) => {
    const style = getComputedStyle(element)
    return {
      size: style.fontSize,
      overflow: element.scrollWidth - element.clientWidth,
    }
  }))
  for (const name of shadeReadability) {
    expect(name.size).toBe('14px')
    expect(name.overflow).toBeLessThanOrEqual(1)
  }
  const professionalIntro = page.getByRole('region', { name: /professional network/i }).locator('.ikona-intro')
  expect(await professionalIntro.evaluate((element) => {
    const style = getComputedStyle(element)
    return { size: style.fontSize, leading: style.lineHeight, weight: style.fontWeight }
  })).toEqual({ size: '17px', leading: '25.5px', weight: '300' })
  await page.setViewportSize({ width: 768, height: 1024 })
  const salon = await page.locator('#professional img').boundingBox()
  expect(salon!.width / salon!.height).toBeGreaterThan(1.3)
  expect(salon!.width / salon!.height).toBeLessThan(1.36)
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await page.setViewportSize({ width: 390, height: 844 })

  const difference = page.getByRole('region', { name: /The IKONA difference/ })
  const intro = difference.getByText('Exceptional hair. Effortless confidence.')
  await expect(intro).toBeVisible()
  await expect(difference.getByRole('heading', { name: 'Premium quality' })).toBeVisible()
  const introStyle = await intro.evaluate(element => {
    const style = getComputedStyle(element)
    return { family: style.fontFamily, style: style.fontStyle, weight: style.fontWeight }
  })
  expect(introStyle.family).toContain('Montserrat')
  expect(introStyle.style).toBe('normal')
  expect(introStyle.weight).toBe('400')
  const pillarTitle = await difference.getByRole('heading', { name: 'Premium quality' }).evaluate(element => getComputedStyle(element).color)
  expect(pillarTitle).toBe('rgb(64, 13, 24)')
  const copy = await difference.getByText('Beautiful hair with a focus on texture, movement and finish.').evaluate(element => getComputedStyle(element).color)
  expect(copy).toBe('rgb(114, 103, 98)')
  const icon = await difference.locator('.ikona-pillar-icon').first().evaluate(element => {
    const style = getComputedStyle(element)
    return { width: style.width, height: style.height, color: style.color }
  })
  expect(icon).toEqual({ width: '44px', height: '44px', color: 'rgb(64, 13, 24)' })
  const mobileGaps = await difference.locator('.ikona-difference-pillar').evaluateAll(elements => {
    const boxes = elements.map(element => element.getBoundingClientRect())
    return boxes.slice(1).map((box, index) => Math.round(box.top - boxes[index].bottom))
  })
  expect(mobileGaps[0]).toBeGreaterThan(30)
  expect(Math.abs(mobileGaps[0] - mobileGaps[1])).toBeLessThan(3)
  const storyLink = difference.getByRole('link', { name: 'Discover our story' })
  await storyLink.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  const focus = await storyLink.evaluate(element => {
    const style = getComputedStyle(element)
    return { width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset }
  })
  expect(focus).toEqual({ width: '2px', color: 'rgb(64, 13, 24)', offset: '3px' })
  await storyLink.hover()
  await expect.poll(() => storyLink.evaluate(element => getComputedStyle(element).textDecorationLine)).toBe('underline')
  await page.setViewportSize({ width: 1440, height: 900 })
  const titleTops = await difference.locator('.ikona-pillar-title').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top))
  expect(Math.max(...titleTops) - Math.min(...titleTops)).toBeLessThan(2)
  await expect(storyLink).toHaveAttribute('href', '/about')

  await page.getByLabel('Email').fill('preview@example.com')
  await page.getByRole('button', { name: 'Join the list' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Nothing was kept' })).toBeVisible()

  expect(errors).toEqual([])
})

test('shared footer stays compact and keeps unpublished pages closed', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
  const footer = page.getByRole('contentinfo')
  const instagram = footer.getByRole('link', { name: 'Follow IKONA on Instagram, opens in a new tab' })
  const facebook = footer.getByRole('link', { name: 'Follow IKONA on Facebook, opens in a new tab' })
  const tiktok = footer.getByRole('link', { name: 'Follow IKONA on TikTok, opens in a new tab' })

  await page.setViewportSize({ width: 1440, height: 900 })
  await footer.scrollIntoViewIfNeeded()
  await expect(footer.getByRole('link', { name: 'IKONA Hair, home' })).toBeVisible()
  await expect(footer.getByText('Where hair becomes iconic.')).toBeVisible()
  await expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/IKONAHairUK/')
  await expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/profile.php?id=61596506909114')
  await expect(tiktok).toHaveAttribute('href', 'https://www.tiktok.com/@ikonahairuk')
  await expect(instagram).toHaveAttribute('target', '_blank')
  await expect(instagram).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(footer.getByText('The IKONA List')).toHaveCount(0)
  await expect(footer.getByRole('heading', { name: 'Shop' })).toBeVisible()
  await expect(footer.getByRole('heading', { name: 'Customer care' })).toBeVisible()
  await expect(footer.getByRole('heading', { name: 'Discover IKONA' })).toBeVisible()
  await expect(footer.getByText('IKONA Hair Limited · Registered in England and Wales · Company No. 17571770')).toBeVisible()
  await expect(footer.getByRole('link', { name: /Company No/ })).toHaveCount(0)
  await expect(footer.getByText(/Registered office/)).toHaveCount(0)
  await expect(footer.getByText(`© ${new Date().getFullYear()} IKONA Hair Limited. All rights reserved.`)).toBeVisible()
  const legal = footer.getByRole('link', { name: 'Privacy policy' })
  const legalStyle = await legal.evaluate((element) => {
    const style = getComputedStyle(element)
    return { color: style.color, size: style.fontSize, weight: style.fontWeight }
  })
  expect(legalStyle).toEqual({ color: 'rgb(64, 13, 24)', size: '13px', weight: '400' })
  const companyStyle = await footer.locator('.ikona-footer-company').evaluate((element) => {
    const style = getComputedStyle(element)
    return { color: style.color, size: style.fontSize, align: style.textAlign }
  })
  expect(companyStyle).toEqual({ color: 'rgb(103, 92, 84)', size: '12px', align: 'center' })
  const legalTops = await footer.locator('.ikona-footer-legal-link').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top))
  expect(Math.max(...legalTops) - Math.min(...legalTops)).toBeLessThan(2)
  await expect(footer.getByText(/VAT/)).toHaveCount(0)
  await expect(page.locator('a[href^="/products/"]')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Your iconic era starts here.' })).toBeVisible()

  const logo = await footer.locator('.ikona-brand-logo').boundingBox()
  expect(logo?.width).toBeGreaterThan(160)
  expect(logo?.width).toBeLessThan(180)
  const social = await instagram.boundingBox()
  expect(social?.width).toBeGreaterThanOrEqual(44)
  expect(social?.height).toBeGreaterThanOrEqual(44)
  const socialStyle = await instagram.evaluate((element) => {
    const style = getComputedStyle(element)
    const icon = element.querySelector('.ikona-icon')
    const iconStyle = icon ? getComputedStyle(icon) : null
    return {
      background: style.backgroundColor,
      color: style.color,
      radius: style.borderTopLeftRadius,
      transform: style.transform,
      icon: iconStyle?.width ?? '',
    }
  })
  expect(socialStyle.background).toBe('rgba(0, 0, 0, 0)')
  expect(socialStyle.color).toBe('rgb(64, 13, 24)')
  expect(socialStyle.radius).toBe('50%')
  expect(socialStyle.transform).toBe('none')
  expect(socialStyle.icon).toBe('22px')

  await instagram.hover()
  await expect.poll(() => instagram.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      color: style.color,
      transform: style.transform,
      duration: style.transitionDuration,
    }
  })).toEqual({
    background: 'rgb(64, 13, 24)',
    color: 'rgb(227, 201, 155)',
    transform: 'none',
    duration: '0.18s, 0.18s',
  })

  await instagram.focus()
  await expect(instagram).toBeFocused()
  expect(await instagram.evaluate(element => getComputedStyle(element).outlineWidth)).toBe('2px')
  await page.keyboard.press('Tab')
  await expect(facebook).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(tiktok).toBeFocused()

  await expect(footer.getByRole('link', { name: 'Length guide' })).toHaveAttribute('href', '/length-guide')
  await expect(footer.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  await expect(footer.getByRole('link', { name: 'Delivery & returns' })).toHaveAttribute('href', '/delivery-returns')
  await expect(footer.getByRole('link', { name: 'Frequently asked questions' })).toHaveAttribute('href', '/faq')
  await expect(footer.getByRole('link', { name: 'Hair care guide' })).toHaveAttribute('href', '/haircare-guide')
  await expect(footer.getByRole('link', { name: 'Our story' })).toHaveAttribute('href', '/about')
  await expect(footer.getByRole('link', { name: 'The journal' })).toHaveAttribute('href', '/journal')
  await expect(footer.getByRole('link', { name: 'Shade match' })).toHaveAttribute('href', '/shade-match')
  await expect(footer.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy-policy')
  await expect(footer.getByRole('link', { name: 'Terms & conditions' })).toHaveAttribute('href', '/terms')
  await expect(footer.getByRole('link', { name: 'Cookie policy' })).toHaveAttribute('href', '/cookie-policy')
  await expect(footer.getByRole('link', { name: 'Cookie preferences' })).toHaveAttribute('href', '/cookie-policy')
  await expect(footer.getByRole('link', { name: 'My account' })).toHaveAttribute('href', '/account')

  await page.setViewportSize({ width: 390, height: 844 })
  const shop = footer.getByRole('button', { name: 'Shop' })
  await shop.focus()
  await page.keyboard.press('Enter')
  await expect(shop).toHaveAttribute('aria-expanded', 'true')
  const shopAll = footer.getByRole('link', { name: 'Shop all extensions' })
  await expect(shopAll).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(shopAll).toBeFocused()
  await shop.focus()
  await page.keyboard.press('Enter')
  await expect(shop).toHaveAttribute('aria-expanded', 'false')
  await expect(shopAll).toBeHidden()

  for (const name of ['Customer care', 'Discover IKONA']) {
    const group = footer.getByRole('button', { name })
    await group.focus()
    await page.keyboard.press(' ')
    await expect(group).toHaveAttribute('aria-expanded', 'true')
  }

  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect(footer.getByRole('link', { name: 'Cookie preferences' })).toHaveAttribute('href', '/cookie-policy')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
})
