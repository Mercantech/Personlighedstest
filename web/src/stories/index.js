import analysts from "./analysts.js";
import diplomats from "./diplomats.js";
import sentinels from "./sentinels.js";
import explorers from "./explorers.js";

export const stories = { ...analysts, ...diplomats, ...sentinels, ...explorers };
export const topics = ["Læring", "Samarbejde", "Under pres"];
export const storyImage = (code, index) =>
  `/illustrations/stories/${code.toLowerCase()}-${index + 1}.webp`;
