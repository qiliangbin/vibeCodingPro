import { onBeforeUnmount, onMounted, type Ref } from 'vue'

export function useInfiniteScroll(
  sentinel: Ref<HTMLElement | null>,
  loadMore: () => void,
  options?: { rootMargin?: string },
) {
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    if (!sentinel.value || !('IntersectionObserver' in window)) {
      const onScroll = () => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 200) {
          loadMore()
        }
      }
      window.addEventListener('scroll', onScroll)
      onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
      return
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore()
      },
      { rootMargin: options?.rootMargin ?? '120px 0px' },
    )
    observer.observe(sentinel.value)
  })

  onBeforeUnmount(() => observer?.disconnect())
}
