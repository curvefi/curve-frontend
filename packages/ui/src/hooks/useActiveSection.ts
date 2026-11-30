import { useEffect, useRef } from 'react'
import { notFalsy } from '@primitives/objects.utils'
import { useRouterState } from '@tanstack/react-router'
import { useLayoutStore } from '@ui/features/layout/store'
import { useLocation, useNavigate } from '@ui/hooks/router'
import { useResizeObserver } from '@ui/hooks/useResizeObserver'

/** Height in pixels of the viewport band used to determine the active section below the navigation bar */
const ACTIVE_SECTION_HEIGHT = 100

type Section<T extends string> = { value: T }

/** Returns the section covering the largest part of the activation band below the sticky navigation. */
const getActiveSection = <T extends string>(elements: readonly HTMLElement[], activationTop: number) => {
  const activationBottom = activationTop + ACTIVE_SECTION_HEIGHT
  // Adjacent sections can both cross the band, so compare their overlap and choose the largest.
  const activeElement = elements
    .map(element => {
      const rect = element.getBoundingClientRect()
      return {
        element,
        overlap: Math.max(0, Math.min(rect.bottom, activationBottom) - Math.max(rect.top, activationTop)),
      }
    })
    .toSorted((a, b) => b.overlap - a.overlap)[0]

  return activeElement?.overlap > 0 ? (activeElement.element.id as T) : undefined
}

/**
 * Synchronizes in-page section navigation with the URL hash and the user's scroll position.
 *
 * The URL hash is the source of truth for `activeSection`. A hash navigation, such as clicking a section link or using
 * browser history, scrolls the matching element into view. Scrolling or resizing determines which section occupies the
 * activation band immediately below the global and section navigation, then replaces the hash without adding a browser
 * history entry or triggering another hash scroll.
 *
 * Each section value must match the `id` of its rendered section element. Attach the returned `navigationRef` to the
 * sticky section navigation so its measured height is included in the activation offset.
 *
 * @param sections Ordered section values matching element IDs and URL hashes.
 * @param includeNavigationHeight Include the navigation's height when it sticks above the sections.
 * @returns The active section, navigation ref and scroll offset below the sticky navigation.
 */
export const useActiveSection = <T extends string>(
  sections: readonly Section<T>[],
  { includeNavigationHeight = true }: { includeNavigationHeight?: boolean } = {},
) => {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const navigationRef = useRef<HTMLElement>(null)
  // Tracks hashes written by the scroll spy so they do not trigger redundant URL-driven scrolling.
  const scrollSpyHashRef = useRef('')
  // Tracks URL-driven scrolling so the scroll spy stays paused until the requested scroll finishes.
  const hashScrollRef = useRef('')
  const isNavigating = useRouterState({ select: state => state.status === 'pending' })
  const globalNavHeight = useLayoutStore(state => state.navHeight)
  const [, sectionNavHeight = 0] = useResizeObserver(navigationRef, { dimension: 'height' })
  // The activation band starts immediately below both stacked navigation bars.
  const activationTop = globalNavHeight + (includeNavigationHeight ? sectionNavHeight : 0)
  const activeSection = sections.find(({ value }) => value === hash)?.value ?? sections[0]?.value

  // URL to page: keep the hash-selected section visible as the layout changes.
  useEffect(() => {
    if (scrollSpyHashRef.current === hash) {
      scrollSpyHashRef.current = ''
      return
    }
    const section = sections.find(({ value }) => value === hash)
    // The target may render after TanStack Router's initial hash scroll attempt.
    const target = section && document.getElementById(section.value)
    const elements = notFalsy(...sections.map(({ value }) => document.getElementById(value)))
    if (!target) return

    const scrollToSection = () => {
      if (
        target.getBoundingClientRect().top < activationTop ||
        getActiveSection<T>(elements, activationTop) !== section.value
      ) {
        hashScrollRef.current = section.value
        target.scrollIntoView()
      }
    }

    scrollToSection()

    // Keep the URL target aligned while asynchronously loaded sections above it change height.
    const observer = new ResizeObserver(scrollToSection)
    elements.forEach(element => observer.observe(element))

    return () => observer.disconnect()
  }, [activationTop, hash, sections])

  // Page to URL: keep the hash synchronized with the section visible below the navigation.
  useEffect(() => {
    const elements = notFalsy(...sections.map(({ value }) => document.getElementById(value)))
    if (!elements.length) return

    const updateActiveSection = () => {
      if (isNavigating) return
      const section = getActiveSection<T>(elements, activationTop)
      // Pause the scroll spy until the URL-driven scroll finishes.
      if (hashScrollRef.current) return
      // Clear the hash at the top so the first section becomes active.
      if (!section && window.scrollY <= activationTop && hash) {
        // eslint-disable-next-line local/no-magic-arguments -- Clear the hash on the current route without triggering scrolling.
        navigate('.', { replace: true, resetScroll: false, hashScrollIntoView: false, hash: '' })
        return
      }
      if (section && section !== hash) {
        scrollSpyHashRef.current = section
        // Replace keeps scrolling out of browser history; disabling hash scrolling prevents a feedback loop.
        navigate(`#${section}`, { replace: true, resetScroll: false, hashScrollIntoView: false })
      }
    }

    const finishHashScroll = () => {
      hashScrollRef.current = ''
      updateActiveSection()
    }

    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('scrollend', finishHashScroll)
    window.addEventListener('resize', updateActiveSection)
    updateActiveSection()

    return () => {
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('scrollend', finishHashScroll)
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [activationTop, hash, isNavigating, navigate, sections])

  return { activeSection, navigationRef, scrollOffset: activationTop }
}
