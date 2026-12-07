# HerIsland · Island Post Office

## Play

Open `dist/index.html` in a desktop browser with WebGL 2 support. The game saves progress in the current browser at the address where you play.

- Select **Enter the island** or **Continue**. You can skip the arrival film with **Esc** or **Skip intro**. If your system uses reduced motion, the game opens as soon as the island loads.
- Walk or sail with **WASD**. Hold **Shift** to run on land and press **E** to interact. Drag left or right to orbit the player and down for an overhead view. The minimap tracks your position and heading.
- Use the sound button to mute the island score and ambient audio. The score stays at a constant level while the wind, surf, wildlife, running water, sports, and conversations fade with distance. See [audio credits](src/assets/audio/SOURCES.md).
- Walk west from the General Store to reach the **Seaside Cottage**. Walk inside with **WASD** or the arrow keys, check your hobbies, change clothes, care for the cats, or furnish the hobby wall.
- Set sail from the pier and follow the bearings to the fishing buoys. Press **E** or **Cast your line** close to a buoy. Speak to Qiuwu at the pier. Cast from the shore of **Stillwater Lake** once per day and wait nine seconds. You might land a lake trout, perch, or carp. Starting on the third consecutive day, you can come up empty.
- Gather chestnuts and berries on **Pinecrest Mountain**. Find matsutake under pines. The apple, cherry, and lemon trees in **Hillside Orchard** ripen one tree at a time, seven days after their last harvest.
- Ask Ahe at **Highland Pasture** to lead the sheep out. Stop at the meadow and watering spot before returning them to the pen. You can trade potatoes or herbs for cheese. Ask Shanshan for permission to gather eggs from the two fixed nesting boxes. Bring your caught chickens to her for checkout at six shells each. Both activities earn Pasture XP.
- Follow the signs from the main town road to the **Hobby Workshop**. Aling offers two lessons per day, worth 10 XP each. Lessons take longer as you progress, and the Progress Album records milestones. At 100 XP you can meet a professor in that hobby.
- Follow the trail north of Pinecrest Mountain to the **Sports Fields**. Find soccer, tennis, basketball, and the **Outdoor Stage**. Stage contests offer three tiers with displayed odds and require at least 60 XP in the hobby.
- Finish a conversation with a climber, swimmer, or rower for three days in a row to receive an invitation. Accept it, complete five lessons, and join the activity.
- Open the post office inbox in the afternoon. Browse the **Women’s Hall of Fame** any time, search its 102 profiles, or draw an unread letter.
- Prepare food during the day. At dinner, ask arriving guests what they’d like, cook their orders, and serve them. Recipes use two to five ingredients and take 30 to 90 seconds. While food cooks, choose replies to chat with guests.
- Check your **Bag** for ingredient expiration dates. Ingredients keep through the following game day. The oldest portions are used first.
- Check today’s and tomorrow’s weather and tide before going out. Sunny days bring more mail and leave fewer ingredients to gather. Rain and high tide can bring more dinner guests, and low tide reveals more clams.
- Use the lower-left button to advance the day. After dinner you can start the next day or keep exploring.

## Her Thoughts Journal

Open **Her Thoughts Journal** from the game toolbar. Choose a mood, write an entry, and save it to receive a reply. **My Reflection** lets you save your own summary for the day. **Past Entries** shows your previous entries and recent moods. In **Field Notes**, you can review island stories, pasture progress, and activity records.

The journal looks for cues in your entry and recent moods in the same browser. It stores entries, reflections, and replies locally and generates replies on the device. Existing player-authored entries keep their original language.

## Build

Install Node.js, run `npm install`, then run `npm run build`. The build creates a self-contained `dist/index.html` and copies the audio credits alongside it. For static hosting, use `dist` as the output directory.

World geometry and collisions live in `src/world.js` and `src/collision.js`. The game interface and rules are in `src/main.js` and `src/game.js`. The player and villagers are in `src/people.js`, the cats and sailboat in `src/companions.js`, and buildings and props in `src/architecture.js` and `src/props.js`. The sky, sea, and painted materials are in `src/landscape.js` and `src/painter.js`.

The Hall of Fame letters adapt 102 profiles from the HerIsland archive and link to their sources in the game. The scenery draws on the colors and brushwork of [Claude Monet’s *Cliff Walk at Pourville*](https://publications.artic.edu/node/135468).
