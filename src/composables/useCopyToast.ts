import { ref } from 'vue'

export function useCopyToast() {
  const toast = ref('')
  let timer: ReturnType<typeof setTimeout> | null = null

  async function copy(text: string, label = '已复制到剪贴板') {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      toast.value = label
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        toast.value = ''
      }, 1600)
      return true
    } catch {
      return false
    }
  }

  return { toast, copy }
}
