const games = [
 {id:'turtle', icon:'🐢', name:'Sea turtle', place:'The coast', goal:'Reach the sea and find a safe route through the shallows.', levels:[
  {title:'The first crossing', prompt:'You hatch at night. A bright hotel glows inland, while the open horizon is faintly bright over the water. Which way?', options:['Toward the open horizon','Toward the hotel lights'], answer:0, hint:'The open horizon leads toward the sea; artificial lights can disorient hatchlings.'},
  {title:'The floating trap', prompt:'A translucent bag drifts beside a cluster of jellyfish. You can see a handle in the current.', options:['Swim around the bag','Bite the floating shape'], answer:0, hint:'A bag is a hazard. Give it space.'},
  {title:'The breathing break', prompt:'You have been swimming underwater. A boat is directly overhead; clear water lies a little farther away.', options:['Surface under the boat','Move to clear water, then surface'], answer:1, hint:'Choose an unobstructed place to breathe.'}]},
 {id:'coconut', icon:'🥥', name:'Coconut', place:'The shoreline', goal:'Travel from a palm to a place where a seed might grow.', levels:[
  {title:'A long drop', prompt:'You fall from a palm. Two landing places are below: soft sand and a busy paved road.', options:['Land on the road','Land on the sand'], answer:1, hint:'Soft sand keeps you away from passing wheels.'},
  {title:'The tide arrives', prompt:'A wave reaches you. Your fibrous husk traps air. What can carry you beyond this beach?', options:['Float with the tide','Sink beneath the sand'], answer:0, hint:'A coconut’s buoyant husk can help it float.'},
  {title:'A new shore', prompt:'You wash ashore. Above the high-tide line is damp sand; the other direction is open water.', options:['Settle above the tide','Roll back into the sea'], answer:0, hint:'A seed needs a stable place with moisture to begin growing.'}]},
 {id:'stone', icon:'🪨', name:'River stone', place:'The riverbed', goal:'Find a resting place as the river changes around you.', levels:[
  {title:'Rain upstream', prompt:'The water rises and nudges you from your bank. Which force moves you?', options:['The flowing water','Your own footsteps'], answer:0, hint:'The current pushes and rolls loose stones.'},
  {title:'A rough passage', prompt:'You tumble with other stones. Their edges strike yours. What changes slowly over many journeys?', options:['Your edges become rounder','You grow a shell'], answer:0, hint:'Repeated collisions can wear away sharp edges.'},
  {title:'A quieter bend', prompt:'The current slows at the inside of a bend. You roll into a pocket of gravel.', options:['Rest among the gravel','Jump back upstream'], answer:0, hint:'Slower water can leave sediment and stones behind.'}]},
 {id:'bee', icon:'🐝', name:'Garden bee', place:'The garden', goal:'Gather nectar and return to shelter before rain.', levels:[
  {title:'Flower signals', prompt:'Two patches lie ahead. One has open flowers; the other has only closed buds.', options:['Visit the open flowers','Wait at the closed buds'], answer:0, hint:'Open flowers are the useful place to look for nectar.'},
  {title:'A windy crossing', prompt:'Rain clouds gather. A sheltered hedge leads toward the hive; an exposed shortcut crosses the road.', options:['Take the sheltered hedge','Cross the exposed road'], answer:0, hint:'Shelter makes this fictional route easier in a rising wind.'},
  {title:'Back at home', prompt:'You recognise the hive entrance beneath a familiar tree. The rain starts.', options:['Enter the hive','Keep flying into the rain'], answer:0, hint:'Your journey’s goal is to return to shelter.'}]},
 {id:'raindrop', icon:'💧', name:'Raindrop', place:'The hillside', goal:'Find a route from a cloud to a stream.', levels:[
  {title:'A heavy cloud', prompt:'Tiny droplets join together until you are heavy enough to fall. What happens next?', options:['Fall as rain','Fly upward under your own power'], answer:0, hint:'Gravity pulls a sufficiently large droplet down.'},
  {title:'The sloping roof', prompt:'You land on a sloped roof. A gutter runs along its lower edge.', options:['Run downhill toward the gutter','Climb up the roof'], answer:0, hint:'On the slope, gravity draws you downhill.'},
  {title:'A fork in the ground', prompt:'The gutter empties into a shallow channel. One branch descends toward a stream; the other rises over a ridge.', options:['Follow the descending channel','Flow uphill over the ridge'], answer:0, hint:'Follow the lower path toward the stream.'}]},
 {id:'seed', icon:'🌱', name:'Windborne seed', place:'The meadow', goal:'Find the conditions to begin growing.', levels:[
  {title:'A ride on the wind', prompt:'Your feathery parachute opens. A gust lifts you from the dry seed head.', options:['Catch the breeze','Fold the parachute and jump'], answer:0, hint:'The parachute helps the wind carry you.'},
  {title:'A landing place', prompt:'You drift over bare pavement and a patch of loose soil.', options:['Land on pavement','Land on loose soil'], answer:1, hint:'Soil gives a young root somewhere to grow.'},
  {title:'Waiting for rain', prompt:'You rest in the soil. The ground is dry today, but rain is forecast.', options:['Wait for moisture','Expect roots to grow without water'], answer:0, hint:'Seeds generally need water before they can germinate.'}]}
];
if (typeof module !== 'undefined') module.exports = games;
