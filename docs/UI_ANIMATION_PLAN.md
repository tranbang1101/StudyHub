# StudyHub UI animation proposals

This document preserves the animation proposals for future review. It is a proposal only; the effects below are not implementation work in this change.

## Motion direction

- Use StudyHub blue for navigation and primary actions, teal for learning progress, and indigo for AI.
- Use opacity and transform for most transitions. Keep controls responsive and avoid layout shifts.
- Keep motion short for actions. Reserve longer motion for the home hero and meaningful progress feedback.
- Respect `prefers-reduced-motion`; disable autoplay and decorative transitions where motion is not needed to understand state.
- Animate progress only after real, saved data is available. Never use motion to imply unrecorded progress or AI availability.

## Proposed animations

| Priority | Area | Effect and trigger | Timing and easing | Accessibility and performance notes |
|---|---|---|---|---|
| P1 | Home hero | Reveal the headline and CTA in a short sequence; fade the photo in with a subtle crop zoom on first load. | 400–650 ms, ease-out | Play once, keep copy visible if motion is reduced, and avoid delaying the primary action. |
| P1 | Home carousel | Crossfade or slide between real education photos; show a small progress indicator for the next slide. | 350–500 ms, ease-in-out | Pause on hover/focus and when the tab is hidden. Disable autoplay under reduced motion. |
| P1 | Course discovery cards | Lift the card slightly, strengthen its border/shadow, gently scale its image, and move the CTA arrow a few pixels. | 160–220 ms, ease-out | Apply to hover and keyboard focus. Do not change card dimensions. |
| P1 | Course search and filters | Fade old results out and new results in; use a restrained skeleton shimmer while waiting for a response. | 180–280 ms | Keep `aria-busy` and loading feedback. Stop shimmer for reduced motion. |
| P1 | Ecosystem menu and mobile drawer | Fade and slide the menu a short distance; reveal drawer links with a small stagger. | 140–220 ms | Preserve keyboard focus and Escape behavior. Mobile navigation should stay in document flow. |
| P2 | Public page sections | Reveal only the section heading and main content group when it enters the viewport. | 350–500 ms, ease-out | Trigger once. Avoid animating every paragraph or card. |
| P2 | Learner dashboard | Fill progress bars from the previous saved value to the newly loaded value; count up confirmed summary values once. | 500–800 ms | Use only persisted data. Provide the final value as text for assistive technology. |
| P2 | Lesson completion | Briefly highlight the completed state after the server confirms the save. | 180–280 ms | Keep an accessible status announcement and do not signal success before confirmation. |
| P2 | Lecturer and Admin actions | Show a loading state on save/publish/approval buttons, then fade in the confirmed status or updated row. | 160–300 ms | Preserve errors and focus. Do not imply success until the server responds. |
| P2 | AI Workspace | Use a slow connection pulse and a typing indicator while the service is responding; reveal streamed content as it arrives. | State-driven | Do not animate sample or unavailable AI as if it were a real response. Keep user and assistant messages readable without motion. |

## Suggested order

Start with the public hero, carousel, menu, and course discovery feedback. Review those at desktop and mobile sizes, then consider the portal feedback for saved progress and confirmed actions. The AI Workspace motion should follow its actual connection and response states.
