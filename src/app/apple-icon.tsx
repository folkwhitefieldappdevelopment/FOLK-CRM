
import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export const size = {
  width: 180,
  height: 180,
}
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 24,
          background: '#3F51B5',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '22%',
        }}
      >
        <svg
          width="130"
          height="130"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2L4.5 9L12 22L19.5 9L12 2Z"
            fill="white"
          />
          <path
            d="M12 2L9 9L12 12L15 9L12 2Z"
            fill="white"
            fillOpacity="0.5"
          />
          <circle cx="4" cy="4" r="1" fill="white" />
          <circle cx="20" cy="5" r="1.5" fill="white" />
          <circle cx="18" cy="18" r="0.8" fill="white" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  )
}
