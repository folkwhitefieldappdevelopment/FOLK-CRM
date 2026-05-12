
import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FOLK Spiritual Gems',
    short_name: 'FOLK GEMS',
    description: 'A contact management center for FOLK outreach.',
    start_url: '/',
    display: 'standalone',
    background_color: '#E8EAF6',
    theme_color: '#3F51B5',
    icons: [
      {
        src: '/icon',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  }
}
