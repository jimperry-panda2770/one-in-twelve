'use strict';
/* The words and their meanings, in three groups. Every word is American English and fit for all ages.
   Easy uses the first group, Medium the first two, and Hard all three. There is no official grade for every word: these are sorted by how common they are.
   Rules for a new word, which tests/unit/words.test.js checks: five letters, one way to say it, not a word when read backwards, and a meaning that doesn't use it. */
self.Words = (() => {
  const LISTS = {
    easy: `
angry|Feeling very mad
apple|A round fruit that grows on trees and is red, green or yellow
awake|Not asleep
bacon|Thin strips of salty pork, often eaten with eggs
badge|A small sign worn by a police officer
baker|A person who makes bread and cakes to sell
beach|Sandy land beside the sea
berry|A small, juicy fruit such as one you'd pick from a bush
black|The darkest color
block|A solid cube of wood that children build with
board|A long, flat piece of wood
brain|The part inside your head that thinks
brave|Not afraid to face danger
bread|Baked food made from flour, often cut for sandwiches
brick|A hard red block used to build walls
brown|The color of chocolate
brush|A tool with bristles for hair, teeth or painting
build|To make something by putting parts together
bunny|A child's word for a rabbit
cabin|A small wooden house in the woods
camel|A desert animal with one or two humps
candy|A sweet treat made with sugar
carry|To hold something while moving it
catch|To grab a ball that is thrown to you
chair|A seat with a back, for one person
chalk|A soft white stick for writing on a blackboard
cheek|The soft side of your face below the eye
chest|The front of your body below the neck
chick|A baby bird from a henhouse
child|A young boy or girl
class|A group of students taught together
clean|Free from dirt
climb|To go up a tree, ladder or mountain
clock|It hangs on a wall or sits on a shelf and shows the time
cloud|A white or gray shape in the sky, made of tiny water drops
clown|A circus performer with a red nose and big shoes
coach|A person who trains a team
count|To say numbers in order
cover|To put something over the top
crawl|To move on your hands and knees like a baby
cream|The thick, rich part of milk
crowd|A large group of people close together
crown|A gold ring with jewels worn on a king's head
daily|Happening every day
dance|To move your body to music
dirty|Covered in mud, dust or stains
dream|The pictures and stories in your mind while you sleep
dress|A piece of clothing with a top and skirt in one
drink|To swallow water or another liquid
drive|To steer a car
eagle|A large bird with a hooked beak and very sharp eyes
early|Before the usual time
earth|The planet we live on
eight|The number after seven
empty|With nothing inside
enjoy|To like doing something
fairy|A tiny make-believe person with wings and a wand
fence|A wooden or wire wall around a yard
field|Open land for crops or for playing sports
first|Coming before all the others
flame|The hot, glowing part of a fire
flash|A sudden, bright burst of light
float|To rest on top of water without sinking
floor|The part of a room you walk on
fresh|Just made or picked, not old or stale
fruit|The sweet part of a plant that holds seeds
funny|Making you giggle
ghost|The spirit of a dead person in a spooky story
giant|A huge person in fairy tales
glass|A hard, clear material used for windows
glove|A cover for your hand with a place for each finger
goose|A bird with a long neck that honks
grape|A small, round fruit that grows in bunches on a vine
grass|The green plant that covers a lawn
green|The color of most leaves
guess|To give an answer you aren't sure about
happy|Feeling glad
heart|The part of your body that pumps blood
heavy|Hard to lift
hello|What you say when you meet someone
honey|A sweet, sticky food made by bees
horse|A large animal with hooves and a mane that people ride
hotel|A building where travelers pay to stay the night
hurry|To move or act fast because you're late
jelly|A sweet, wobbly spread that goes with peanut butter
juice|The liquid squeezed from oranges or other fruit
kitty|A pet name for a young cat
knife|A tool with a sharp blade for cutting
large|Big in size
laugh|The sound you make when something is funny
learn|To gain knowledge or a new skill
lemon|A sour yellow fruit
light|What the sun and lamps give so that we can see
lunch|The meal in the middle of the day
magic|Tricks that seem impossible, done with a wand and a hat
metal|A hard, shiny material such as iron or gold
money|Coins and bills used to buy things
month|One of the twelve parts of a year
mouse|A tiny furry animal with a long tail that likes cheese
movie|A story shown on a big screen
muddy|Covered with wet dirt
music|Sounds made by singing or playing instruments
night|The dark time between sunset and sunrise
north|The direction opposite south
nurse|A person who cares for sick people in a hospital
ocean|A huge body of salt water
onion|A round vegetable with layers that can make you cry
paint|Colored liquid that you spread on walls or pictures
panda|A black and white bear that eats bamboo
paper|Thin sheets for writing, drawing or printing
party|A gathering of people to celebrate and have fun
patch|A piece of cloth sewn over a hole
peach|A juicy fruit with fuzzy skin and a large pit
pearl|A smooth, round gem found inside an oyster
penny|A coin worth one cent
phone|You use it to call and text people
photo|A picture taken with a camera
piano|A large instrument with black and white keys
pilot|A person who flies an airplane
pizza|A flat, round food topped with sauce and cheese
plane|A machine with wings that flies people through the sky
plant|A living thing with roots and leaves
plate|A flat dish that holds your food
point|The sharp end of a pencil or pin
porch|A covered space at the front door of a home
prize|Something you win
proud|Pleased with something you did well
puppy|A young dog
queen|A woman who rules a country, or a king's wife
quick|Fast
quiet|Making little or no noise
quilt|A warm bed cover sewn from many pieces of cloth
radio|A device that plays music and talk sent through the air
reach|To stretch out your arm to touch something
right|The opposite of left
river|A long, wide stream of water that flows to the sea
robot|A machine that can do jobs by itself
ruler|A straight tool for measuring inches
salad|A cold dish of lettuce and other vegetables
sandy|Covered with tiny grains, like a beach
scarf|A long cloth worn around the neck to keep warm
scary|Making you feel afraid
share|To let others use or have part of what is yours
shark|A big ocean fish with rows of sharp teeth and a fin on its back
sharp|Able to cut easily
sheep|A farm animal that gives us wool
shelf|A flat board on a wall for holding books
shell|The hard outside of a turtle, snail or egg
shiny|Bright and polished, like a new coin
shirt|Clothing for the top part of your body
short|Not long or tall
silly|Foolish in a funny way
skate|To glide on ice in boots with blades
skirt|Clothing that hangs from the waist
smell|What you do with your nose
smile|To turn up the corners of your mouth when you're pleased
snack|A small bit of food between meals
snail|A slow, slimy animal that carries its home on its back
snake|A long, thin reptile with no legs
sound|Anything you can hear
south|The direction opposite north
space|The place beyond the sky, where stars and planets are
spell|To put letters in the right order to make a word
stamp|A small sticker that pays for mailing a letter
stand|To be up on your feet
stone|A small piece of rock
storm|Bad weather with strong wind and rain
story|A tale about people and events
stove|A kitchen machine with burners for cooking
sunny|Bright with no clouds in the sky
sweet|Tasting like sugar
swing|A hanging seat you ride back and forth
table|A piece of furniture with a flat top and legs
teach|To help someone learn
think|To use your mind
three|The number after two
throw|To send a ball flying from your hand
thumb|The short, thick finger on the side of your hand
tiger|A big wild cat with orange fur and black stripes
toast|Bread that has been browned with heat
tooth|A hard white thing in your mouth that a dentist checks
touch|To feel something with your fingers
towel|A thick cloth for drying yourself
tower|A tall, narrow building
train|A line of cars that runs on a railroad track
truck|A large vehicle that carries heavy loads
uncle|The brother of your mother or father
visit|To go and see a person or place
wagon|A small cart with four wheels that a child can pull
watch|A small clock worn on your wrist
water|The clear liquid that falls as rain
whale|The largest kind of animal in the sea
wheel|A round part that turns so that a car can roll
white|The color of fresh snow
witch|A woman with a broom and pointed hat in fairy tales
woman|A grown-up girl
world|The earth and all the people on it
write|To make words with a pencil or pen
young|Not old
zebra|An African animal with black and white stripes`,
    medium: `
adopt|To take someone else's child into your family for good
agent|A person who acts or does business for someone else
agree|To have the same opinion
alarm|A loud signal that warns of danger
album|A set of songs released together
alert|Wide awake and ready to act
alien|A being from another planet
alley|A narrow passage between buildings
amaze|To fill with great surprise
angle|The space between two lines that meet at a point
ankle|The joint between your foot and your leg
apron|A cloth worn over clothes while cooking
arena|A large building for sports and concerts, with seats all around
argue|To disagree with angry words
arrow|A thin, pointed stick shot from a bow
attic|The space just under the roof of a house
avoid|To stay away from
award|A prize given for doing something well
aware|Knowing that something is happening
bagel|A ring-shaped bread roll, often eaten with cream cheese
beard|Hair that grows on a man's chin and cheeks
bench|A long seat for several people
blade|The flat, sharp cutting part of a tool
blank|With nothing written on it
blast|A powerful explosion
blend|To mix completely
blink|To shut and open your eyes quickly
bloom|To open into a flower
brief|Lasting only a short time
broom|A long-handled tool for sweeping
cargo|Goods carried by a ship, truck or plane
chain|A line of metal rings joined together
chart|Information shown as a graph or table
chase|To run after someone to catch them
cheap|Low in price
cheer|To shout with joy for your team
chess|A board game with kings, queens and knights
chief|The leader of a group
chili|A spicy dish of beans, meat and peppers
choir|A group of people who sing together
cliff|A high, steep wall of rock
cloth|Woven material, such as cotton, used for sewing
coast|The land along the edge of the sea
coral|Hard, colorful material that forms ocean reefs
couch|A long, soft seat for the living room
cough|To push air out of your throat with a sudden noise
crane|A tall machine that lifts heavy things
crumb|A tiny piece of bread or cake
curve|A line that bends smoothly
dairy|A farm or business that makes milk and cheese
delay|To make something happen later than planned
diary|A book for writing about your day and private thoughts
diner|A small, casual restaurant with a counter and booths
ditch|A long, narrow channel dug beside a road
dizzy|Feeling as if everything is spinning
doubt|A feeling of not being sure
dough|The soft mix of flour and water that becomes bread
dozen|A group of twelve
draft|The first, rough version of a piece of writing
elbow|The joint in the middle of your arm
elect|To choose a leader by voting
enemy|A person who wants to harm you; the opposite of a friend
equal|The same in size, number or value
error|A mistake
event|Something important that happens
exact|Completely correct in every detail
faint|Hard to see or hear; very weak
false|Not true
feast|A very large, special meal
ferry|A boat that carries people and cars across a river or bay
fever|A body temperature that is too high
flood|A great flow of water over land that is usually dry
flour|A powder made from ground grain, used in baking
frame|The border around a picture
frost|Thin white ice that forms on cold mornings
giddy|So happy and excited that you feel light-headed
globe|A round map of the earth
grasp|To hold tightly
gravy|A sauce made from the juices of cooked meat
greet|To welcome someone with words or a wave
guide|A person who shows visitors the way
habit|Something you do often, almost without thinking
hobby|Something you enjoy doing in your free time
honor|Great respect, or a special award
humor|The quality of being funny
image|A picture
index|The list at the back of a book that tells you where to look
jewel|A precious stone such as a ruby
judge|The person in charge of a courtroom
kneel|To lower your body so that you rest on your shins
label|A tag that tells what something is
ladle|A deep spoon with a long handle, for serving soup
layer|One thickness of something on top of another
limit|The point you may not go past
loyal|Always faithful to friends or country
lunar|Having to do with the moon
maple|A tree whose sap is made into a syrup for pancakes
mayor|The elected leader of a city
medal|A metal disk given to a winner
model|A small copy of a car, ship or plane
motor|A machine that makes something move
nerve|A fiber that carries messages between the body and brain
noble|Having fine qualities such as honesty and courage
novel|A long, made-up story in a book
opera|A play in which the words are sung
orbit|The path of a planet around the sun
organ|A body part with a special job, such as the lungs
ounce|A unit of weight; sixteen make a pound
owner|The person something belongs to
panic|Sudden, wild fear
pause|To stop for a short time
peace|A time without war
petal|One of the colored parts of a flower
plaza|An open public square in a city
polar|Having to do with the North Pole or South Pole
price|The amount you pay for something
pride|The good feeling you get from doing something well
proof|Facts that show something is true
quest|A long search for something important
quote|To repeat someone's exact words
raise|To lift up
ranch|A large farm for cattle or horses
rapid|Very fast
ratio|A comparison of two amounts, such as three to one
reply|To answer
rhyme|Words that end with the same sound, such as cat and hat
roast|To cook in an oven with dry heat
rough|Not smooth
royal|Having to do with a king or queen
rural|Having to do with the country, not the city
scale|A machine that tells how much something weighs
scene|One part of a play or movie
scout|A person sent ahead to look around
shade|A cool, darker place out of the sun
shore|The land at the edge of a lake or sea
skill|The ability to do something well
solar|Having to do with the sun
solid|Firm and hard, not liquid or gas
solve|To find the answer to a problem
spare|Kept as an extra, like a tire in the trunk
stage|The raised platform where actors perform
steam|The hot mist that rises from boiling water
steep|Rising sharply, like the side of a mountain
tribe|A group of people who share customs and ancestors
unite|To join together as one
urban|Having to do with the city
valid|Acceptable by the rules, like a ticket that still works
vital|Absolutely necessary for life
vocal|Having to do with the voice
yield|To slow down and let others go first`,
    hard: `
abbey|A building where monks or nuns live and pray
abide|To put up with; to tolerate
abyss|A hole so deep that it seems to have no bottom
acute|Sharp and severe, such as pain; also an angle under 90 degrees
adept|Very skilled
adobe|A sun-dried brick made of clay and straw
agile|Able to move quickly and easily
aloof|Cool and distant toward other people
amass|To gather a large amount over time
amble|To walk at a slow, relaxed pace
ample|More than enough
antic|A silly or playful act
aorta|The largest artery in the body
ardor|Great passion or enthusiasm
askew|Crooked; not straight
atoll|A ring-shaped coral island around a lagoon
atone|To make up for something you did wrong
avert|To turn away or prevent, such as a disaster
avian|Having to do with birds
basil|A sweet-smelling herb used in pesto
bayou|A slow, swampy stream in the southern United States
blunt|Not sharp; also, honest without being gentle
boast|To talk with too much pride about yourself
brash|Bold in a loud, rude way
brawn|Strong muscles
brine|Very salty water used for pickling
brisk|Quick and full of energy
broth|A thin, clear soup
budge|To move just a little
cadet|A student at a military school
caulk|To seal cracks around a tub or window
chasm|A deep, wide crack in the ground
chord|Three or more musical notes played together
clasp|A small fastener on a necklace
cleat|A shoe with studs on the bottom, worn on a sports field
cloak|A loose coat without sleeves
comet|A ball of ice and dust in space with a long, glowing tail
covet|To want something that belongs to another person
crave|To want very badly
crest|The very top of a hill or wave
crypt|An underground room, often used for burials
daunt|To make someone feel afraid or discouraged
decoy|A fake duck used by hunters to attract real ones
deter|To discourage someone from doing something
dogma|A belief that you're expected to accept without question
dwell|To live in a place
easel|A stand that holds an artist's painting
eerie|Strange in a spooky way
ember|A small piece of glowing coal in a dying fire
enact|To make into a law
evade|To get away from by using tricks
evict|To force a tenant to leave a home
expel|To force a student to leave school for good
feign|To pretend
feral|Wild, like a stray cat that has never been tamed
finch|A small songbird with a short, thick beak for seeds
fjord|A narrow inlet of sea between steep cliffs, as in Norway
flair|A natural talent, or a sense of style
flora|The plants of a region
foyer|An entrance hall
frail|Weak and easily broken
gaudy|Too bright and showy
gaunt|Very thin and bony, as if from hunger
genre|A type of book, movie or music, such as mystery
gloat|To enjoy your own success, or another's failure, too much
gorge|A deep, narrow valley with steep sides
gourd|A hard-skinned fruit that can be dried and used as a bowl
grime|Dirt that is rubbed in and hard to clean off
guile|Clever trickery
gusto|Great enjoyment and energy
haiku|A Japanese poem with three short lines
hasty|Done too quickly
haven|A safe place
havoc|Great confusion and damage
heist|A daring robbery
helix|A spiral shape, like the one in DNA
hoist|To lift with ropes or machinery
husky|A strong dog that pulls sleds over snow
idiom|A phrase such as "raining cats and dogs"
inept|Clumsy and without skill
infer|To work something out from clues
irate|Extremely angry
irony|When events turn out the opposite of what you'd expect
ivory|The hard white material of an elephant's tusks
jaunt|A short trip for fun
joust|To fight on horseback with long lances
karma|The idea that good or bad deeds come back to you
knack|A natural ability to do something
knoll|A small, rounded hill
larva|An insect's young, wormlike form, such as a caterpillar
latch|A small metal catch that holds a gate shut
ledge|A narrow shelf of rock on a cliff
livid|Furious
llama|A woolly pack animal from South America
lucid|Clear and easy to understand
lurch|To move with a sudden, unsteady jerk
lyric|The words of a song
macaw|A large, bright parrot with a long tail
manor|A large country house with land
mirth|Laughter and merry fun
mourn|To feel deep sorrow for someone who has died
naive|Too trusting because of a lack of experience
niche|A place or role that suits you perfectly
nomad|A person who moves from place to place with no fixed home
oasis|A place in the desert with water and trees
pecan|A nut used in a sweet Southern pie
pesky|Annoying, like a fly
plaid|A pattern of crossed stripes, as on a kilt
prank|A playful trick
proxy|A person given the power to act or vote for another
qualm|An uneasy feeling that something may be wrong
quell|To calm or put down, such as a riot
quirk|An odd habit that makes someone different
relic|An object that has survived from long ago
savor|To enjoy a taste slowly
scoff|To make fun of something as silly or worthless
scone|A small, crumbly biscuit served with tea
sheen|A soft shine
shrew|A tiny, mouselike animal with a long, pointed nose
sieve|A tool with tiny holes for draining or sifting
slosh|To splash around in a container
sloth|A slow animal that hangs upside down from trees
smirk|A smug, annoying little grin
snare|A trap for catching small animals
stoic|Showing no feeling even when in pain
strut|To walk in a proud, showy way
suave|Smooth, charming and polite
swath|A long, wide strip, as one cut by a mower
swoon|To faint from strong emotion
tepid|Only slightly warm
terse|Using very few words, almost rudely
tiara|A small jeweled crown worn by a princess
torso|The body without the head, arms and legs
trait|A quality you're born with, such as eye color
trite|Used so often that it's no longer interesting
truce|An agreement to stop fighting for a while
tutor|A teacher who works with one student at a time
vapor|Tiny drops of liquid floating in the air as mist
venue|The place where a concert or event is held
vigil|A quiet watch kept through the night
vivid|Very bright and clear
vouch|To promise that someone is honest or good
waive|To give up a right by choice
waltz|A graceful ballroom dance in three-quarter time
whisk|A wire kitchen tool for beating eggs
wield|To hold and use, such as a sword
wince|To pull back slightly in pain
wrath|Fierce anger
yearn|To long for something deeply
zesty|Having a strong, pleasant, spicy flavor`
  };
  // Words with meanings close enough to be confused. Word Match never offers two from the same line.
  const ALIKE = `
quick rapid brisk hasty
livid irate angry wrath
abyss chasm gorge cliff ledge
prank antic
happy giddy
scary eerie
beach coast shore
world earth globe
photo image
alert aware awake
novel story
truce peace
crave covet yearn
evade avoid avert deter
adept agile skill knack flair
boast gloat pride proud
jaunt quest
berry fruit apple grape peach
table bench chair couch
smile smirk laugh
brave noble
funny silly humor
muddy dirty
frail faint
large giant ample
sheen shiny
cloak scarf
avian finch macaw eagle goose chick
bayou river
trite naive
kneel crawl
think guess infer
child young kitty puppy bunny chick
gravy broth
bread toast dough bagel bacon
mirth gusto
horse camel llama
tower block brick
crest cliff
party feast
nomad scout
plaza alley
movie opera scene stage
solve reply
water steam vapor frost
abbey manor hotel cabin
queen crown royal tiara
money penny price
terse blunt
light flash flame blast
panic doubt
snack lunch feast
build unite blend
error doubt
touch smell sound
swath layer
stand climb raise hoist
heist crypt
strut swing amble
swoon mourn wince
music lyric chord sound
loyal vouch
night month
wield carry catch
share greet
venue arena
choir vocal
exact equal
quiet stoic aloof tepid
watch clock`.trim().split('\n').map(line => line.split(' '));

  const meanings = new Map(), group = new Map(), groups = {};
  for (const [name, text] of Object.entries(LISTS)) {
    groups[name] = text.trim().split('\n').map(line => { const [word, meaning] = line.split('|'); meanings.set(word, meaning); group.set(word, name); return word; });
  }
  return {
    groups, count: meanings.size, all: [...meanings.keys()],
    has: word => meanings.has(word), meaning: word => meanings.get(word), group: word => group.get(word),
    alike: (a, b) => ALIKE.some(line => line.includes(a) && line.includes(b))
  };
})();
