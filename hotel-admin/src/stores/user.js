import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * 管理员状态管理
 */
export const useAdminStore = defineStore('admin', () => {
  const token = ref(localStorage.getItem('admin_token') || '')
  const adminInfo = ref(JSON.parse(localStorage.getItem('admin_info') || 'null'))

  const isLoggedIn = computed(() => !!token.value)
  const username = computed(() => adminInfo.value?.username || '')
  const isHotelAdmin = computed(() => adminInfo.value?.hotelId != null)

  function setLoginInfo(tokenValue, admin) {
    token.value = tokenValue
    adminInfo.value = admin
    localStorage.setItem('admin_token', tokenValue)
    localStorage.setItem('admin_info', JSON.stringify(admin))
  }

  function logout() {
    token.value = ''
    adminInfo.value = null
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_info')
  }

  return {
    token,
    adminInfo,
    isLoggedIn,
    username,
    isHotelAdmin,
    setLoginInfo,
    logout,
  }
})
