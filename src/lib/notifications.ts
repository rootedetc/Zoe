export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications')
    return false
  }

  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false

  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

export async function subscribeToPushNotifications(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn('Push notifications not supported')
    return null
  }

  try {
    const registration = await navigator.serviceWorker.ready
    const vapiKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapiKey) as unknown as ArrayBuffer,
    })
    return subscription
  } catch (err) {
    console.error('Failed to subscribe to push notifications:', err)
    return null
  }
}

export function sendLocalNotification(title: string, body: string, data?: Record<string, unknown>) {
  if ('serviceWorker' in navigator && Notification.permission === 'granted') {
    navigator.serviceWorker.ready.then((registration) => {
      registration.showNotification(title, {
        body,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        data,
      })
    })
  }
}

export function scheduleBillReminder(billName: string, dueDate: string, amount: number) {
  sendLocalNotification(
    'Bill Due',
    `${billName} ($${amount.toFixed(2)}) is due today`,
    { type: 'bill_due', bill: billName, url: '/finance/bills' }
  )
}

export function scheduleGoalReminder(goalTitle: string, progress: number, target: number) {
  const pct = target > 0 ? ((progress / target) * 100).toFixed(0) : '0'
  sendLocalNotification(
    'Goal Update',
    `${goalTitle}: ${pct}% complete`,
    { type: 'goal_reminder', goal: goalTitle, url: '/goals' }
  )
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}
