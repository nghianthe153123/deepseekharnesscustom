// The composer remains in ConversationRoot so switching out of the blank-draft
// phase does not remount its textarea.

import { useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import {
  FISH_LOGO_BELLY_PATH, FISH_LOGO_PATH, FISH_LOGO_VIEWBOX, IconChevronDownOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { workspaceTitleOf } from '@deepseek-ai/dsh-util-workspace-path'
import type { ConversationContentProps } from '../contract/slots.ts'
import css from './HeroShell.module.css'

/** The owner's locale seat type, passed to hero chrome as a plain prop. */
type HeroTranslate = ConversationContentProps['t']

/**
 * Basename label for the workspace chip (the shared derivation);
 * separator-only paths echo the raw cwd.
 * @param cwd - workspace directory path (non-empty).
 * @returns chip label.
 */
export function workspaceLabel(cwd: string): string {
  const base = workspaceTitleOf(cwd)
  return base !== '' ? base : cwd
}

/**
 * The workspace chip (folder + label + chevron), always interactive: before
 * the first message the workspace stays switchable — picking another one
 * moves the New Session flow to that workspace's blank session. Without a
 * label the chip renders its placeholder state: closed folder + the
 * "Choose workspace" call to action.
 * @param props.label - chip label (see {@link workspaceLabel}); omitted → placeholder.
 * @param props.menuOpen - menu expansion echo.
 * @param props.onClick - menu toggle.
 * @returns the chip button element.
 */
export function WorkspaceChip({ buttonRef, label, menuOpen = false, onClick, t }: {
  buttonRef?: RefObject<HTMLButtonElement>
  label?: string | undefined
  menuOpen?: boolean
  onClick?: () => void
  t: HeroTranslate
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={css.workspace}
      title={label}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={onClick}
    >
      {label === undefined
        ? <IconFolderCloseRegular className={css.folder} size={16} />
        : <IconFolderOpenRegular className={css.folder} size={16} />}
      <span className={css.workspaceLabel}>{label ?? t('hero.chooseWorkspace')}</span>
      <IconChevronDownOutlineRegular className={css.chevron} size={12} />
    </button>
  )
}

/** Hero chrome props. The workspace selector belongs to the composer toolbar. */
export interface HeroShellProps {
  /** The owner's locale seat, passed down as a plain prop. */
  t: HeroTranslate
  /** Authorized renderer for the hero brand-mark slot. */
  renderSlot: ConversationContentProps['renderSlot']
  /** Saved local display name for the greeting. */
  displayName?: string | undefined
  /** Overlay content after the stack (modals). */
  children?: ReactNode
}

/* Hover swim morph targets: the resting FISH_LOGO_PATH with weighted
   regional deformation baked in (generated programmatically — parse the
   path's absolute M/C/L/Z commands, displace points with smoothstep falloff
   weights, emit the same command structure so SMIL can interpolate `d`
   between them). Tail: rotation about (15.6, 5.2) with weight growing toward
   the tail tip (x>15, y<8.5) — UP -7°, DOWN +6°. Mouth/fin swoosh: a bend,
   not a rotation — vertical lift with weight-squared falloff from the body
   anchor (14.1, 15.0), so the near end stays seated and the mouth corner
   sweeps most, a smile lift (UP -0.7 units at the tip, DOWN +0.5). The eye
   subpaths carry zero weight and stay fixed. */
const HERO_SWIM_UP_PATH =
  'M15.797 1.547C15.708 1.984 15.767 2.633 15.797 2.977C15.827 3.321 15.922 3.503 15.978 3.611C16.034 3.719 16.044 3.788 16.132 3.624C16.220 3.459 16.382 2.878 16.505 2.625C16.628 2.372 16.608 2.293 16.867 2.106C17.127 1.919 17.819 1.655 18.064 1.505C18.310 1.356 18.279 1.388 18.339 1.211C18.399 1.034 18.458 0.632 18.427 0.444C18.396 0.255 18.257 0.171 18.152 0.081C18.048 -0.008 18.000 -0.065 17.801 -0.095C17.601 -0.124 17.201 -0.170 16.955 -0.095C16.710 -0.019 16.522 0.082 16.329 0.356C16.136 0.629 15.886 1.110 15.797 1.547ZM12.722 2.542C12.647 2.741 12.666 2.919 12.728 3.099C12.789 3.279 12.862 3.501 13.090 3.624C13.318 3.746 13.822 3.747 14.095 3.833C14.367 3.919 14.531 4.006 14.726 4.140C14.921 4.275 15.112 4.454 15.264 4.641C15.416 4.829 15.550 5.162 15.638 5.264C15.725 5.366 15.765 5.419 15.791 5.253C15.818 5.087 15.826 4.572 15.797 4.270C15.767 3.969 15.719 3.736 15.616 3.445C15.512 3.154 15.310 2.746 15.176 2.523C15.043 2.300 14.950 2.226 14.814 2.106C14.678 1.986 14.555 1.869 14.358 1.802C14.161 1.735 13.830 1.687 13.633 1.705C13.437 1.722 13.330 1.767 13.178 1.907C13.026 2.047 12.797 2.343 12.722 2.542ZM16.236 4.754C16.163 5.007 16.218 5.093 16.242 5.164C16.265 5.235 16.260 5.270 16.379 5.181C16.498 5.091 16.739 4.771 16.955 4.629C17.171 4.488 17.299 4.366 17.675 4.332C18.050 4.298 18.861 4.493 19.206 4.424C19.551 4.354 19.655 4.129 19.745 3.915C19.834 3.701 19.820 3.371 19.745 3.137C19.669 2.903 19.431 2.649 19.294 2.510C19.158 2.371 19.094 2.336 18.926 2.301C18.759 2.266 18.486 2.266 18.290 2.301C18.093 2.336 17.939 2.390 17.746 2.510C17.553 2.630 17.309 2.832 17.131 3.022C16.953 3.212 16.830 3.360 16.681 3.649C16.532 3.938 16.309 4.502 16.236 4.754ZM1.014 10.093C1.012 10.253 1.201 10.692 1.302 10.891C1.403 11.091 1.407 11.148 1.620 11.291C1.834 11.434 2.182 11.708 2.581 11.752C2.981 11.795 3.631 11.637 4.016 11.551C4.401 11.464 4.643 11.068 4.890 11.233C5.137 11.399 5.295 12.189 5.499 12.546C5.703 12.902 5.712 12.961 6.114 13.372C6.515 13.784 7.315 14.595 7.907 15.015C8.499 15.436 9.134 15.673 9.664 15.894C10.194 16.114 10.585 16.221 11.086 16.339C11.586 16.457 12.107 16.544 12.667 16.602C13.227 16.661 13.740 16.719 14.446 16.690C15.153 16.661 16.244 16.544 16.906 16.426C17.567 16.308 17.988 16.144 18.416 15.982C18.843 15.820 19.073 15.735 19.470 15.455C19.867 15.175 20.489 14.626 20.799 14.302C21.108 13.978 21.164 13.836 21.326 13.511C21.488 13.186 21.667 12.721 21.771 12.352C21.874 11.984 21.946 11.785 21.946 11.298C21.946 10.811 21.903 9.980 21.771 9.431C21.638 8.883 21.341 8.364 21.150 8.009C20.959 7.655 20.830 7.528 20.623 7.307C20.416 7.085 20.233 6.902 19.909 6.681C19.585 6.459 19.180 6.169 18.679 5.978C18.179 5.787 17.630 5.593 16.906 5.533C16.182 5.474 15.002 5.547 14.336 5.621C13.671 5.695 13.371 5.816 12.914 5.978C12.458 6.140 12.021 6.344 11.596 6.593C11.172 6.842 10.705 7.191 10.367 7.471C10.028 7.751 9.920 7.793 9.565 8.273C9.210 8.752 8.518 9.942 8.236 10.348C7.954 10.755 8.025 10.605 7.874 10.711C7.723 10.816 7.556 10.933 7.329 10.980C7.103 11.028 6.746 11.053 6.515 10.997C6.284 10.941 5.908 10.792 5.942 10.644C5.976 10.495 6.439 10.376 6.718 10.107C6.998 9.838 7.453 9.421 7.619 9.031C7.784 8.640 7.778 8.111 7.712 7.762C7.646 7.414 7.343 7.075 7.222 6.941C7.100 6.808 7.040 6.905 6.983 6.961C6.927 7.018 6.962 7.166 6.881 7.282C6.800 7.397 6.790 7.472 6.498 7.655C6.207 7.839 5.422 8.193 5.133 8.382C4.843 8.572 4.853 8.605 4.763 8.791C4.674 8.977 4.725 9.423 4.598 9.499C4.470 9.575 4.227 9.265 4.001 9.247C3.774 9.229 3.538 9.272 3.241 9.390C2.943 9.508 2.510 9.839 2.218 9.955C1.927 10.070 1.640 10.088 1.490 10.084C1.339 10.080 1.393 9.930 1.314 9.932C1.234 9.933 1.016 9.933 1.014 10.093Z'
const HERO_SWIM_DOWN_PATH =
  'M15.797 2.288C15.708 2.663 15.767 3.138 15.797 3.402C15.827 3.667 15.922 3.795 15.978 3.875C16.034 3.956 16.044 4.008 16.132 3.885C16.220 3.762 16.382 3.330 16.505 3.139C16.628 2.949 16.608 2.890 16.867 2.742C17.127 2.595 17.819 2.378 18.064 2.253C18.310 2.128 18.279 2.162 18.339 1.994C18.399 1.825 18.458 1.429 18.427 1.244C18.396 1.058 18.257 0.971 18.152 0.881C18.048 0.792 18.000 0.735 17.801 0.705C17.601 0.676 17.201 0.630 16.955 0.705C16.710 0.781 16.522 0.892 16.329 1.156C16.136 1.420 15.886 1.914 15.797 2.288ZM12.722 3.077C12.647 3.228 12.666 3.358 12.728 3.493C12.789 3.627 12.862 3.793 13.090 3.885C13.318 3.977 13.822 3.978 14.095 4.044C14.367 4.111 14.531 4.175 14.726 4.284C14.921 4.392 15.112 4.531 15.264 4.694C15.416 4.858 15.550 5.171 15.638 5.264C15.725 5.357 15.765 5.399 15.791 5.253C15.818 5.107 15.826 4.638 15.797 4.387C15.767 4.137 15.719 3.972 15.616 3.751C15.512 3.530 15.310 3.230 15.176 3.062C15.043 2.894 14.950 2.836 14.814 2.742C14.678 2.649 14.555 2.554 14.358 2.500C14.161 2.446 13.830 2.406 13.633 2.420C13.437 2.434 13.330 2.475 13.178 2.585C13.026 2.694 12.797 2.925 12.722 3.077ZM16.236 4.792C16.163 5.002 16.218 5.101 16.242 5.166C16.265 5.232 16.260 5.263 16.379 5.183C16.498 5.102 16.739 4.808 16.955 4.684C17.171 4.560 17.299 4.466 17.675 4.437C18.050 4.408 18.861 4.567 19.206 4.512C19.551 4.457 19.655 4.273 19.745 4.107C19.834 3.942 19.820 3.697 19.745 3.521C19.669 3.346 19.431 3.157 19.294 3.053C19.158 2.948 19.094 2.920 18.926 2.893C18.759 2.867 18.486 2.867 18.290 2.893C18.093 2.920 17.939 2.962 17.746 3.053C17.553 3.143 17.309 3.294 17.131 3.435C16.953 3.577 16.830 3.678 16.681 3.904C16.532 4.130 16.309 4.582 16.236 4.792ZM1.474 8.557C1.434 8.711 1.511 9.182 1.560 9.401C1.610 9.619 1.602 9.664 1.772 9.868C1.943 10.073 2.211 10.444 2.583 10.629C2.955 10.813 3.617 10.925 4.004 10.976C4.390 11.027 4.670 10.702 4.902 10.935C5.133 11.168 5.208 11.980 5.392 12.374C5.575 12.767 5.582 12.857 6.001 13.297C6.420 13.737 7.296 14.583 7.907 15.015C8.517 15.448 9.134 15.673 9.664 15.894C10.194 16.114 10.585 16.221 11.086 16.339C11.586 16.457 12.107 16.544 12.667 16.602C13.227 16.661 13.740 16.719 14.446 16.690C15.153 16.661 16.244 16.544 16.906 16.426C17.567 16.308 17.988 16.144 18.416 15.982C18.843 15.820 19.073 15.735 19.470 15.455C19.867 15.175 20.489 14.626 20.799 14.302C21.108 13.978 21.164 13.836 21.326 13.511C21.488 13.186 21.667 12.721 21.771 12.352C21.874 11.984 21.946 11.785 21.946 11.298C21.946 10.811 21.903 9.980 21.771 9.431C21.638 8.883 21.341 8.364 21.150 8.009C20.959 7.655 20.830 7.528 20.623 7.307C20.416 7.085 20.233 6.902 19.909 6.681C19.585 6.459 19.180 6.169 18.679 5.978C18.179 5.787 17.630 5.593 16.906 5.533C16.182 5.474 15.002 5.547 14.336 5.621C13.671 5.695 13.371 5.816 12.914 5.978C12.458 6.140 12.021 6.344 11.596 6.593C11.172 6.842 10.705 7.191 10.367 7.471C10.028 7.751 9.920 7.793 9.565 8.273C9.210 8.752 8.518 9.942 8.236 10.348C7.954 10.755 8.025 10.606 7.874 10.711C7.723 10.816 7.556 10.937 7.331 10.979C7.106 11.022 6.748 11.036 6.522 10.965C6.296 10.895 5.939 10.702 5.976 10.555C6.013 10.409 6.470 10.342 6.745 10.088C7.019 9.834 7.462 9.418 7.624 9.031C7.786 8.643 7.777 8.111 7.717 7.763C7.656 7.414 7.372 7.073 7.261 6.939C7.149 6.804 7.099 6.898 7.047 6.953C6.996 7.009 7.025 7.159 6.952 7.271C6.878 7.383 6.866 7.475 6.608 7.625C6.350 7.776 5.663 8.028 5.403 8.173C5.144 8.318 5.147 8.333 5.052 8.496C4.956 8.659 4.948 9.112 4.830 9.151C4.711 9.190 4.536 8.820 4.342 8.730C4.147 8.639 3.946 8.602 3.663 8.610C3.380 8.618 2.932 8.767 2.644 8.777C2.356 8.786 2.077 8.717 1.937 8.666C1.797 8.615 1.881 8.491 1.804 8.473C1.727 8.454 1.515 8.402 1.474 8.557Z'
const HERO_BELLY_UP_PATH =
  'M18.257 11.803C18.271 11.721 18.286 11.675 18.350 11.611C18.414 11.547 18.530 11.451 18.641 11.419C18.752 11.387 18.920 11.403 19.014 11.419C19.109 11.435 19.174 11.484 19.206 11.512C19.238 11.541 19.245 11.575 19.206 11.589C19.168 11.604 19.046 11.546 18.976 11.600C18.905 11.654 18.800 11.829 18.784 11.913C18.767 11.997 18.805 12.029 18.877 12.105C18.949 12.181 19.201 12.321 19.217 12.369C19.234 12.416 19.024 12.373 18.976 12.391C18.927 12.408 19.000 12.475 18.926 12.473C18.853 12.471 18.647 12.441 18.537 12.380C18.426 12.319 18.309 12.201 18.262 12.105C18.215 12.009 18.242 11.886 18.257 11.803ZM7.203 13.913C7.352 13.855 8.546 14.397 9.241 14.494C9.936 14.591 10.493 14.655 11.371 14.494C12.250 14.333 13.487 13.703 14.512 13.527C15.537 13.352 16.800 13.410 17.521 13.440C18.242 13.469 18.379 13.562 18.839 13.703C19.298 13.844 20.216 14.037 20.277 14.285C20.338 14.533 19.724 14.907 19.206 15.191C18.688 15.475 17.772 15.811 17.169 15.987C16.566 16.164 16.309 16.207 15.588 16.251C14.867 16.295 13.505 16.280 12.843 16.251C12.180 16.221 12.128 16.193 11.613 16.075C11.098 15.957 10.296 15.748 9.752 15.542C9.207 15.337 8.771 15.111 8.346 14.840C7.921 14.568 7.054 13.970 7.203 13.913Z'
const HERO_BELLY_DOWN_PATH =
  'M18.257 11.803C18.271 11.721 18.286 11.675 18.350 11.611C18.414 11.547 18.530 11.451 18.641 11.419C18.752 11.387 18.920 11.403 19.014 11.419C19.109 11.435 19.174 11.484 19.206 11.512C19.238 11.541 19.245 11.575 19.206 11.589C19.168 11.604 19.046 11.546 18.976 11.600C18.905 11.654 18.800 11.829 18.784 11.913C18.767 11.997 18.805 12.029 18.877 12.105C18.949 12.181 19.201 12.321 19.217 12.369C19.234 12.416 19.024 12.373 18.976 12.391C18.927 12.408 19.000 12.475 18.926 12.473C18.853 12.471 18.647 12.441 18.537 12.380C18.426 12.319 18.309 12.201 18.262 12.105C18.215 12.009 18.242 11.886 18.257 11.803ZM7.174 13.909C7.324 13.852 8.542 14.396 9.241 14.494C9.940 14.591 10.493 14.655 11.371 14.494C12.250 14.333 13.487 13.703 14.512 13.527C15.537 13.352 16.800 13.410 17.521 13.440C18.242 13.469 18.379 13.562 18.839 13.703C19.298 13.844 20.216 14.037 20.277 14.285C20.338 14.533 19.724 14.907 19.206 15.191C18.688 15.475 17.772 15.811 17.169 15.987C16.566 16.164 16.309 16.207 15.588 16.251C14.867 16.295 13.505 16.280 12.843 16.251C12.180 16.221 12.128 16.193 11.613 16.075C11.098 15.957 10.296 15.748 9.752 15.542C9.207 15.337 8.776 15.112 8.346 14.840C7.917 14.568 7.025 13.967 7.174 13.909Z'

/**
 * The hero fish (34px wide), static at rest. Hovering swims the whale in
 * place: a gentle head-up sway (CSS, on the hitbox hover) while the body
 * itself morphs — SMIL interpolates `d` through the tail-up and tail-down
 * targets on the same 1.6s period, so the tail wags and the fin flutters in
 * real curve deformation. Decorative — hidden from the accessibility tree;
 * reduced motion keeps the static filled logo on hover (sampled at
 * mouseenter; a mid-hover preference change takes effect on the next enter).
 * @param props.hovering - driven by the hitbox parent's pointer state.
 * @returns the fish svg element.
 */
function HeroFish({ hovering }: { hovering: boolean }) {
  return (
    <svg
      className={css.fish}
      width={34}
      height={(34 * FISH_LOGO_VIEWBOX.height) / FISH_LOGO_VIEWBOX.width}
      viewBox={`0 0 ${FISH_LOGO_VIEWBOX.width} ${FISH_LOGO_VIEWBOX.height}`}
      fill="none"
      aria-hidden="true"
    >
      <path d={FISH_LOGO_PATH} fill="currentColor">
        {hovering && (
          <animate
            attributeName="d"
            values={`${FISH_LOGO_PATH};${HERO_SWIM_UP_PATH};${FISH_LOGO_PATH};${HERO_SWIM_DOWN_PATH};${FISH_LOGO_PATH}`}
            keyTimes="0;0.35;0.55;0.75;1"
            calcMode="spline"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
            dur="1.6s"
            repeatCount="indefinite"
          />
        )}
      </path>
      <path d={FISH_LOGO_BELLY_PATH} fill="#F6FAFB">
        {hovering && (
          <animate
            attributeName="d"
            values={`${FISH_LOGO_BELLY_PATH};${HERO_BELLY_UP_PATH};${FISH_LOGO_BELLY_PATH};${HERO_BELLY_DOWN_PATH};${FISH_LOGO_BELLY_PATH}`}
            keyTimes="0;0.35;0.55;0.75;1"
            calcMode="spline"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
            dur="1.6s"
            repeatCount="indefinite"
          />
        )}
      </path>
    </svg>
  )
}

/**
 * Render the hero chrome (headline only; no composer, no workspace row).
 * @param props - see {@link HeroShellProps}.
 * @returns the centered hero element tree.
 */
export function HeroShell({ t, renderSlot, displayName, children }: HeroShellProps) {
  const [hovering, setHovering] = useState(false)
  return (
    <div className={css.root}>
      <div className={css.stack}>
        <div className={css.headline}>
          {/* figma 34:10412: fish 34×25 leading the headline, gap 10. */}
          <span
            className={css.fishHitbox}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch'
                && window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
                setHovering(true)
              }
            }}
            onPointerLeave={() => { setHovering(false) }}
          >
            {renderSlot('conversation.hero.brand.mark', { size: 34, className: css.fish }, {
              fallback: <HeroFish hovering={hovering} />,
            })}
          </span>
          <span className={css.titleGroup}>
            {/* Own element: keeps the headline text addressable apart from the badge. */}
            <span className={css.title}>{t('hero.headline', { name: displayName?.trim() ? ` ${displayName.trim()}` : '' })}</span>
            <span className={css.previewBadge}>{t('hero.preview')}</span>
          </span>
        </div>
        <div className={css.body}>
          {/* The composer remains mounted outside this component. */}
        </div>
      </div>
      {children}
    </div>
  )
}
