import { behavior } from "./interactive.mjs";
// The preserved script binds the lightbox only to the original gallery selectors.
export const workBehavior =
  behavior.replace(".gallery img,.grid .zoom img", ".workZoom img") +
  String.raw`
;for(const slider of document.querySelectorAll('.splitView input')){
 slider.oninput=()=>slider.parentElement.style.setProperty('--cut',slider.value+'%')
}
`;
