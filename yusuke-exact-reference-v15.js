/* Yusuke exact user-reference sprite renderer v15.
 * All visible poses are cut from the user's supplied 1536x1024 four-by-four
 * character artwork, including its authentic teal bangs, yellow sleeveless
 * shirt, green trousers and white shoes. No AI redraw or palette shifts.
 * The alpha-cleaned PNG was produced once from that image, so runtime does
 * not expose JPEG-white backdrops or allocate a new texture each frame.
 *
 * There are sixteen unique illustrated images in the source. The engine
 * reuses them for movement, air, hit, Square and specials: no fake claim of
 * having sixteen independent jump/knockdown drawings.
 */
(function(root){
  "use strict";
  const WIDTH=1536, HEIGHT=1024, CW=384, CH=256, ANCHOR_X=174;
  const MAX_RENDER_HEIGHT=208;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  // 16 exact crops, each local to its 384x256 grid tile. The local source
  // data, including the blue strike accents, is retained unpainted.
  const BOUNDS=Object.freeze([
    [72,0,283,251],[61,12,281,251],[60,12,335,251],[60,11,290,251],
    [59,10,287,251],[56,8,357,251],[60,8,295,251],[60,15,318,251],
    [59,5,314,251],[58,11,342,251],[50,12,327,251],[55,12,365,251],
    [41,12,301,253],[51,12,343,255],[27,16,372,253],[64,4,305,253]
  ]);
  const FRAMES=Object.freeze(BOUNDS.map((b,i)=>Object.freeze({
    x:(i%4)*CW+b[0],y:Math.floor(i/4)*CH+b[1],
    w:b[2]-b[0],h:b[3]-b[1],ax:ANCHOR_X-b[0],key:i
  })));

  // V16: dedicated eight-cel breathing idle and eight-cel walking atlas.
  // The attack sheet remains the sole source of attack, guard, hurt and special poses.
  // Optional V17 authored motion atlases. Preserve the v16 walk/idle and
  // legacy source sprites as a fallback if artwork hasn't been deployed yet.
  const V17_BACK_TURN_SRC = "characters/yusuke/yusuke_walk_backward_turn_12frames.png";
  const V17_RUN_DASH_SRC = "characters/yusuke/yusuke_run_dash_12frames.png";
  // V24: 18 hand-authored dash poses, independent from the L3 run cycle.
  // Grid is 6 × 3 on the original 1774 × 887 transparent source.
  const V24_DASH_SRC = "characters/yusuke/yusuke_dash_v24_18frames.png";
  let dashV24=null,dashV24Status="unrequested";
  function loadV24Dash(){
    if(dashV24Status!=="unrequested" || typeof root.Image!=="function")return;
    dashV24Status="loading";
    const picture=new root.Image();
    picture.decoding="async";
    picture.onload=()=>{
      if((picture.naturalWidth||picture.width)===1774 &&
         (picture.naturalHeight||picture.height)===887){
        dashV24=root.MugenYusukeArtV29?.prepare(picture,"movement-v24")||picture;
        dashV24Status="ready";
      }else dashV24Status="invalid";
    };
    picture.onerror=()=>{dashV24Status="missing";};
    picture.src=V24_DASH_SRC;
  }
  const V17_IDLE_SRC = "characters/yusuke/yusuke_idle_12frames.png";
  const V17_WALK_SRC = "characters/yusuke/yusuke_walk_forward_12frames.png";
  // V21: extended 24-frame authored forward walk (6×4, 256px cells).
  // It overrides only the forward walk. Idle, run, backwalk and dash are preserved.
  const V21_WALK_SRC = "characters/yusuke/yusuke_walk_forward_v21_24frames.png";
  const V22_WALK_SRC = "characters/yusuke/yusuke_walk_forward_v22_24frames.png";
  // V33: replacement 18-frame 6x3 atlas (256x256 per cel). Retain V22
  // as fallback until the full-resolution transparent PNG is deployed.
  const V33_WALK_SRC = "characters/yusuke/yusuke_walk_forward_v33_18frames.png";
  let walkV33=null,walkV33Status="unrequested";
  function loadV33Walk(){
    if(walkV33Status!=="unrequested" || typeof root.Image!=="function")return;
    walkV33Status="loading";
    const image=new root.Image();
    image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1536 &&
         (image.naturalHeight||image.height)===768){
        walkV33=image;walkV33Status="ready";
      }else walkV33Status="invalid";
    };
    image.onerror=()=>{walkV33Status="missing";};
    image.src=V33_WALK_SRC;
  }
  let walkV22=null,walkV22Status="unrequested";
  let walkSynthesizedV22=null;
  function maybeSynthesizeWalkFallback(){
    // V22's real 24 unique PNG frames make synthetic halfway-poses redundant.
    // Avoid a large Canvas allocation on the first gameplay frame unless
    // that art failed to load and we actually need the offline fallback.
    if(!walkSynthesizedV22 && walkV17 && !walkV22 &&
      ["missing","invalid"].includes(walkV22Status)){
      walkSynthesizedV22=root.MugenWalkPolishV22?.generate(walkV17)||null;
    }
  }
  function loadV22Walk(){
    if(walkV22Status!=="unrequested"||typeof root.Image!=="function")return;
    walkV22Status="loading";
    const image=new root.Image();
    image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1536 &&
         (image.naturalHeight||image.height)===1024){
        walkV22=image;walkV22Status="ready";
      }else{
        walkV22Status="invalid";maybeSynthesizeWalkFallback();
      }
    };
    image.onerror=()=>{
      walkV22Status="missing";maybeSynthesizeWalkFallback();
    };
    image.src=V22_WALK_SRC;
  }
  let walkV21=null,walkV21Status="unrequested";
  function loadV21Walk(){
    if(walkV21Status!=="unrequested" || typeof root.Image!=="function")return;
    walkV21Status="loading";
    const image=new root.Image();
    image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1536 &&
         (image.naturalHeight||image.height)===1024){
        walkV21=image;walkV21Status="ready";
      }else walkV21Status="invalid";
    };
    image.onerror=()=>{walkV21Status="missing";};
    image.src=V21_WALK_SRC;
  }
  let backTurnV17=null, runDashV17=null, idleV17=null, walkV17=null, v17Requested=false;
  let runOnlyV20=null, dashOnlyV20=null;
  // Split the already-deployed combined texture into two cached render targets:
  // RUN loops row 0; DASH plays row 1 exactly once. Never mix their frames.
  function splitRunDashV20(atlas) {
    if(!root.document?.createElement)return;
    try {
      const surfaces=[];
      for(let row=0;row<2;row++){
        const canvas=root.document.createElement("canvas");
        canvas.width=1536;canvas.height=256;
        const context=canvas.getContext("2d",{willReadFrequently:true});
        if(!context)return;
        context.imageSmoothingEnabled=false;
        context.drawImage(atlas,0,row*256,1536,256,0,0,1536,256);
        const pixels=context.getImageData(0,0,1536,256);
        const data=pixels.data;
        // Remove desaturated white checkerboard/halo pixels from cel edges.
        for(let p=0;p<data.length;p+=4){
          const r=data[p],g=data[p+1],b=data[p+2];
          if(r>185 && g>185 && b>185 &&
             Math.max(r,g,b)-Math.min(r,g,b)<24)data[p+3]=0;
        }
        context.putImageData(pixels,0,0);
        surfaces.push(canvas);
      }
      runOnlyV20=root.MugenYusukeArtV29?.prepare(surfaces[0],"movement-v17")||surfaces[0];
      dashOnlyV20=root.MugenYusukeArtV29?.prepare(surfaces[1],"movement-v17")||surfaces[1];
    }catch(_){/* Keep the already-deployed combined atlas as fallback. */}
  }
  function loadV17Movement(){
    if(v17Requested || typeof root.Image !== "function")return;
    v17Requested=true;
    function load(src,set){
      const image=new root.Image();
      image.decoding="async";
      image.onload=()=>{if((image.naturalWidth||image.width)===1536 &&
        (image.naturalHeight||image.height)===512)set(image);};
      image.onerror=()=>{}; // Missing optional art must not break existing movement.
      image.src=src;
    }
    load(V17_BACK_TURN_SRC,image=>{backTurnV17=image;});
    load(V17_RUN_DASH_SRC,image=>{runDashV17=image;splitRunDashV20(image);});
    load(V17_IDLE_SRC,image=>{
      idleV17=image;
      root.MugenYusukePaletteV30?.setReference(image);
    });
    load(V17_WALK_SRC,image=>{
      walkV17=image;
      maybeSynthesizeWalkFallback();
    });
  }
  function v17Pose(clip,relative,t,fighter){
    let image,number=0,rate=12,loop=true,count=6;
    if(clip==="idle"){
      image=idleV17;count=12;
    }else if(clip==="forward"){
      // New 18-frame heel-to-toe cycle takes priority once loaded.
      // Unlike dash and run, forward walking stays tied to real travel.
      image=walkV33||walkV22||walkV21||walkSynthesizedV22||walkV17;
      const replacement=image===walkV33;
      const extended=image!==walkV17;
      rate=replacement?22:(extended?24:13);
      count=replacement?18:(extended?24:12);
    }else if(clip==="retreat" || clip==="backdash"){
      image=backTurnV17;rate=clip==="backdash"?20:12;
    }else if(clip==="turn"){
      image=backTurnV17;rate=10;number=6;loop=false;
    }else if(clip==="rush"){
      image=dashV24||dashOnlyV20||runDashV17;
      rate=dashV24?60:24;
      number=dashV24?0:(dashOnlyV20?0:6);
      count=dashV24?18:6;
      loop=false;
    }else if(clip==="sprint"){
      image=runOnlyV20||runDashV17;rate=12;loop=true;
    }
    if(!image)return null;
    const dashProgress=clip==="rush" && (fighter?.dashDuration||0)>0
      ? Math.max(0,Math.min(1,(fighter.dashElapsed||0)/fighter.dashDuration))
      : null;
    // Ground locomotion tracks real displacement, so it pauses against a
    // wall and stays phase-coherent across walk, retreat and L3 running.
    const stridePhase=["forward","retreat","sprint"].includes(clip) &&
      Number.isFinite(fighter?.gaitPhase)
      ? Math.floor(((fighter.gaitPhase%1)+1)%1*count) : null;
    const distancePhase=clip==="forward" &&
      Number.isFinite(fighter?.walkCycleDistance)
      ? Math.floor(((Math.max(0,fighter.walkCycleDistance)%240)/240)*count)
      : null;
    const step=dashProgress!==null
      // Render exactly one original pose per fixed 60Hz tick on the
      // 0.30-second R1 burst. The epsilon keeps the first pose visible.
      ? Math.min(count-1,Math.floor(Math.max(0,dashProgress-0.000001)*count))
      : stridePhase!==null?stridePhase:
        distancePhase!==null?distancePhase:Math.floor(Math.max(0,t)*rate);
    const index=number+(loop?step%count:Math.min(count-1,step));
    const dashOriginal=image===dashV24;
    const col=index%6,row=Math.floor(index/6);
    const x0=dashOriginal?Math.round(col*1774/6):col*256;
    const x1=dashOriginal?Math.round((col+1)*1774/6):x0+256;
    const y0=dashOriginal?Math.round(row*887/3):row*256;
    const y1=dashOriginal?Math.round((row+1)*887/3):y0+256;
    const frame={x:x0,y:y0,w:x1-x0,h:y1-y0,ax:(x1-x0)/2,key:index};
    // Keep the illustrated body approximately the same height through walking,
    // sprinting and dashing. Previous .94 scaling made the run disproportionately small.
    const scale=dashOriginal?.815:Math.min(.96,MAX_RENDER_HEIGHT/220);
    const source=dashOriginal?"movement-v24":image===walkV33?"movement-v33":
      image===walkV22?"movement-v22":
      image===walkV21?"movement-v21":
      image===walkSynthesizedV22?"movement-v22-generated":"movement-v17";
    return {image,frame,index,clip,scale,
      part:source,source,progress:0,frameCount:count};
  }
  // V18 crouch artwork uses a 5x2 texture so it cannot share V17's 6-column crops.
  const V18_CROUCH_SRC = "characters/yusuke/yusuke_crouch_crouchwalk_10frames.png";
  let crouchImageV18=null, crouchRequestedV18=false;
  function loadV18Crouch(){
    if(crouchRequestedV18 || typeof root.Image!=="function")return;
    crouchRequestedV18=true;
    const image=new root.Image();
    image.decoding="async";
    image.onload=()=>{if((image.naturalWidth||image.width)===1280 &&
       (image.naturalHeight||image.height)===512)crouchImageV18=image;};
    image.onerror=()=>{}; // Never replace legacy art with a broken texture.
    image.src=V18_CROUCH_SRC;
  }
  function v18CrouchPose(clip,t,fighter){
    if(!crouchImageV18 || (clip!=="crouch" && clip!=="crouchWalk"))return null;
    const index=clip==="crouch" ? Math.min(4,Math.floor(Math.max(0,t)*12))
      : 5+(Number.isFinite(fighter?.gaitPhase)
        ? Math.min(4,Math.floor(((fighter.gaitPhase%1)+1)%1*5))
        : Math.floor(Math.max(0,t)*12)%5);
    // The authored feet are at local y=244, so crop the empty final 12 pixels.
    const frame={x:(index%5)*256,y:Math.floor(index/5)*256,
      w:256,h:244,ax:128,key:index};
    return {image:crouchImageV18,frame,index,clip,
      scale:Math.min(.85,MAX_RENDER_HEIGHT/frame.h),
      part:"movement-v18",source:"movement-v18",progress:0,frameCount:10};
  }
  // V19: true-alpha 14-pose jump atlas. Crops are measured from the
  // 256x256 normalized frame cels; the game physics owns world Y motion.
  const V19_JUMP_SRC="characters/yusuke/yusuke_jump_landing_14frames.png";
  const V19_JUMP_BOUNDS=Object.freeze([
    [62,42,195,242],[75,85,181,242],[71,62,185,242],[66,37,190,242],
    [70,50,187,242],[80,74,177,242],[78,92,177,242],[60,61,197,242],
    [70,50,187,242],[70,42,187,242],[64,50,191,242],[74,76,183,242],
    [70,99,186,242],[58,43,197,242]
  ]);
  let jumpV19=null, jumpRequestedV19=false;
  function loadV19Jump(){
    if(jumpRequestedV19 || typeof root.Image!=="function")return;
    jumpRequestedV19=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{if((image.naturalWidth||image.width)===1024 &&
      (image.naturalHeight||image.height)===1024) jumpV19=image;};
    image.onerror=()=>{}; // Missing optional artwork keeps the legacy jump.
    image.src=V19_JUMP_SRC;
  }
  function v19JumpPose(clip,t,vy){
    if(!jumpV19 || !["jumpRise","jumpFall","landing"].includes(clip))return null;
    let index=0;
    if(clip==="landing") index=t<.085?12:13;
    else if(clip==="jumpRise"){
      if(t<.13) index=Math.min(3,Math.floor(t*31));
      else if(vy > -170) index=8;
      else index=Math.min(7,4+Math.floor((t-.13)*13));
    }else{
      index=8+Math.min(3,Math.floor(clamp(Math.max(0,vy)/1120)*4));
    }
    const b=V19_JUMP_BOUNDS[index],cx=(index%4)*256,cy=Math.floor(index/4)*256;
    const frame={x:cx+b[0],y:cy+b[1],w:b[2]-b[0],h:b[3]-b[1],ax:128-b[0],key:index};
    return {image:jumpV19,frame,index,clip,scale:1,
      part:"jump-landing-v19",source:"jump-landing-v19",progress:0,frameCount:14};
  }
  // V23: full-body high guard, actual guard impacts, and planted recovery.
  // 4 columns x 2 rows, RGBA, 256px cells. Does not affect combat collision.
  const V23_GUARD_SRC="characters/yusuke/yusuke_guard_hold_hit_8frames.png";
  let guardV23=null,guardRequestedV23=false;
  function loadV23Guard(){
    if(guardRequestedV23 || typeof root.Image!=="function")return;
    guardRequestedV23=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{if((image.naturalWidth||image.width)===1024 &&
      (image.naturalHeight||image.height)===512)
         guardV23=root.MugenYusukeArtV29?.prepare(image,"guard-v23")||image;};
    image.onerror=()=>{}; // Retain the reference sheet if this atlas is unavailable.
    image.src=V23_GUARD_SRC;
  }
  function v23GuardPose(clip,t,fighter){
    if(!guardV23 || (clip!=="guard" && clip!=="guardRecover"))return null;
    let index=0;
    if(clip==="guardRecover"){
      index=t<.085?6:7;
    }else if((fighter?._guardImpactTimer||0)>0){
      index=fighter?._guardImpactHeavy?5:4;
    }else if(t<.075){
      index=0;
    }else if(t<.155){
      index=1;
    }else{
      index=Math.floor(t*8)%2?2:3;
    }
    // Crop through foot line 244, leaving a 2px floor gap, not 12px hover.
    const frame={x:(index%4)*256,y:Math.floor(index/4)*256,
      w:256,h:244,ax:128,key:index};
    return {image:guardV23,frame,index,clip,scale:.96,
      part:"guard-v23",source:"guard-v23",progress:0,frameCount:8};
  }
  // V24: Backward R1 quick-step uses its own eight real alpha cels.
  // This is visual-only. Existing dash vector, cooldown, damage and i-frames
  // remain authoritative; forward dash and L3 sprint are left untouched.
  const V24_DODGE_SRC="characters/yusuke/yusuke_dodge_quickstep_8frames.png";
  let dodgeV24=null,dodgeRequestedV24=false;
  function loadV24Dodge(){
    if(dodgeRequestedV24 || typeof root.Image!=="function")return;
    dodgeRequestedV24=true;
    const image=new root.Image(); image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1024 &&
         (image.naturalHeight||image.height)===512)dodgeV24=image;
    };
    image.onerror=()=>{}; // Safe fallback to the V17 backdash poses.
    image.src=V24_DODGE_SRC;
  }
  function v24DodgePose(clip,fighter){
    if(!dodgeV24 || clip!=="backdash" || !fighter)return null;
    if(!(fighter.dashDuration>0 && fighter.dashDirection!==fighter.facing))return null;
    // Use latched dash progress, not wall-clock time, so all eight cels
    // finish in sync with the real backward R1 movement.
    const p=Math.min(.9999,Math.max(0,
      (Number(fighter.dashElapsed)||0)/Math.max(.08,Number(fighter.dashDuration)||.26)));
    const index=Math.min(7,Math.floor(p*8));
    // Shared crop preserves pose-to-pose proportions and the foot anchor.
    const frame={x:(index%4)*256+24,y:Math.floor(index/4)*256+28,
      w:192,h:217,ax:104,key:index};
    return {image:dodgeV24,frame,index,clip,scale:Math.min(.95,MAX_RENDER_HEIGHT/217),
      part:"dodge-v24",source:"dodge-v24",progress:p,frameCount:8};
  }
  // V32: new coherent 30-frame Square combo, rebuilt from the uploaded
  // fight recording: jab, cross, body strike, and full-sized rising uppercut.
  // These are body-only transparent PNGs. Existing blue hit VFX, 60 Hz
  // physics, move costs and real hitboxes remain independent and unchanged.
  const V32_COMBO_SRC="characters/yusuke/yusuke_square_3hit_v32.png";
  const V32_UPPER_SRC="characters/yusuke/yusuke_square_upper_v32.png";
  // V34: ONE 30-frame RGBA atlas, six columns by five rows of 320x256.
  // Original authored punches/uppercut, matched body size and planted feet.
  const V34_MASTER_SRC="characters/yusuke/yusuke_square_master_v34_30frames.png";
  // V35: source-video-guided 30 original keyframes, consistent yellow/navy
  // costume, 320x256 tiles, one character at a time, no baked blue VFX.
  const V35_MASTER_SRC="characters/yusuke/yusuke_square_master_v35_30frames.png";
  let v35Master=null;
  // V36: 30 separately inspected complete full-body sprites, rebuilt from the supplied gameplay recording.
  const V36_MASTER_SRC="characters/yusuke/yusuke_square_master_v36_30frames.png";
  let v36Master=null;
  let v34Master=null;
  const V32_ROWS=Object.freeze({light:0,cross:1,body:2});
  let v32Light=null,v32Upper=null,v32Requested=false;
  function loadV32Combo(){
    if(v32Requested||typeof root.Image!=="function")return;
    v32Requested=true;
    function fetch(src,w,h,store){
      const image=new root.Image();image.decoding="async";
      image.onload=()=>{
        if((image.naturalWidth||image.width)===w &&
           (image.naturalHeight||image.height)===h)store(image);
      };
      image.onerror=()=>{}; // Remain playable with the previous V25/V28 art.
      image.src=src;
    }
    fetch(V32_COMBO_SRC,1536,768,image=>{v32Light ||= image;});
    fetch(V32_UPPER_SRC,1280,768,image=>{v32Upper ||= image;});
    fetch(V34_MASTER_SRC,1920,1280,image=>{v34Master ||= image;});
    fetch(V35_MASTER_SRC,1920,1280,image=>{v35Master ||= image;});
    fetch(V36_MASTER_SRC,1920,1280,image=>{v36Master ||= image;});
  }
  function v32SquarePose(clip,progress,fighter){
    if(!fighter?.grounded)return null;
    let image,index,frame,frameCount;
    // All four Square moves share the SAME pixel palette, 194px render
    // height family, 320px crop width, and 244px painted foot baseline.
    // Never switch to a different atlas at the uppercut transition.
    const master=v36Master||v35Master||v34Master;
    if(master && (clip==="upper" ||
        Object.prototype.hasOwnProperty.call(V32_ROWS,clip))){
      const first=clip==="upper"?18:V32_ROWS[clip]*6;
      const count=clip==="upper"?12:6;
      // The authored six-cel ground sequence uses a readable lead-in,
      // crisp accent and sustained settle instead of equal-duration stepping.
      const keys=[0,.105,.245,.405,.61,.82];
      let cel=0;for(let k=0;k<keys.length;k++)if(progress>=keys[k])cel=k;
      index=first+(count===6?cel:Math.min(count-1,Math.floor(clamp(progress)*count)));
      frame={x:(index%6)*320,y:Math.floor(index/6)*256,
        w:320,h:256,ax:160,key:index};
      const version=master===v36Master?"square-combo-v36":
        master===v35Master?"square-combo-v35":"square-combo-v34";
      return {image:master,frame,index,clip,scale:.96,
        part:version,source:version,
        progress,frameCount:30};
    }
    if(clip==="upper"){
      image=v32Upper;
      if(!image)return null;
      index=Math.min(11,Math.floor(clamp(progress)*12));
      frame={x:(index%4)*320,y:Math.floor(index/4)*256,
        w:320,h:256,ax:160,key:index};
      frameCount=12;
    }else if(Object.prototype.hasOwnProperty.call(V32_ROWS,clip)){
      image=v32Light;
      if(!image)return null;
      const local=Math.min(5,Math.floor(clamp(progress)*6));
      index=V32_ROWS[clip]*6+local;
      frame={x:(index%6)*256,y:Math.floor(index/6)*256,
        w:256,h:256,ax:128,key:index};
      frameCount=18;
    }else return null;
    return {image,frame,index,clip,scale:.96,
      part:"square-combo-v32",source:"square-combo-v32",
      progress,frameCount};
  }
  // V25: three authored six-frame punch animations, reserved for grounded
  // Square light / cross / body. Existing hitboxes, cancel timing, and VFX
  // thresholds are intentionally unchanged.
  const V25_LIGHT_COMBO_SRC="characters/yusuke/yusuke_light_combo_18frames.png";
  const V25_ATTACK_ROWS=Object.freeze({light:0,cross:1,body:2});
  let lightComboV25=null,lightComboRequestedV25=false;
  function loadV25LightCombo(){
    if(lightComboRequestedV25 || typeof root.Image!=="function")return;
    lightComboRequestedV25=true;
    const image=new root.Image();
    image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1536 &&
         (image.naturalHeight||image.height)===768)
         lightComboV25=root.MugenYusukeArtV29?.prepare(image,"light-combo-v25")||image;
    };
    image.onerror=()=>{}; // Missing optional art falls back to prior attack sprites.
    image.src=V25_LIGHT_COMBO_SRC;
  }
  function v25LightComboPose(clip,progress,fighter){
    if(!lightComboV25 || !fighter?.grounded ||
       !Object.prototype.hasOwnProperty.call(V25_ATTACK_ROWS,clip))return null;
    const local=Math.min(5,Math.floor(clamp(progress)*6));
    const index=V25_ATTACK_ROWS[clip]*6+local;
    const frame={x:(index%6)*256,y:Math.floor(index/6)*256,
      w:256,h:240,ax:128,key:index};
    return {image:lightComboV25,frame,index,clip,
      scale:Math.min(.9,MAX_RENDER_HEIGHT/240),
      part:"light-combo-v25",source:"light-combo-v25",
      progress,frameCount:18};
  }
  // V26: dedicated 16-cel Triangle heavy animation.
  const V26_HEAVY_SRC="characters/yusuke/yusuke_heavy_combo_triangle_16frames.png";
  let heavyV26=null,heavyRequestedV26=false;
  function loadV26Heavy(){
    if(heavyRequestedV26 || typeof root.Image!=="function")return;
    heavyRequestedV26=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1024 &&
        (image.naturalHeight||image.height)===1024)
         heavyV26=root.MugenYusukeArtV29?.prepare(image,"heavy-triangle-v26")||image;
    };
    image.onerror=()=>{}; // Preserve legacy heavy pose on upload failure.
    image.src=V26_HEAVY_SRC;
  }
  function v26HeavyPose(clip,progress,fighter){
    if(clip!=="heavy" || !heavyV26 || !fighter?.grounded)return null;
    const index=Math.min(15,Math.floor(clamp(progress)*16));
    const frame={x:(index%4)*256,y:Math.floor(index/4)*256,
      w:256,h:245,ax:128,key:index};
    return {image:heavyV26,frame,index,clip,
      scale:Math.min(.91,MAX_RENDER_HEIGHT/245),
      part:"heavy-triangle-v26",source:"heavy-triangle-v26",
      progress,frameCount:16};
  }
  // V39: first three Triangle hits share one 12-frame navy-costume family.
  // Fourth Triangle alone selects a separate 12-frame rising uppercut.
  const V39_HEAVY_SRC="characters/yusuke/yusuke_triangle_heavy_chain_v39_12frames.png";
  const V39_UPPER_SRC="characters/yusuke/yusuke_triangle_uppercut_v39_12frames.png";
  let heavyV39=null,uppercutV39=null,v39Requested=false;
  function loadV39Triangle(){
    if(v39Requested || typeof root.Image!=="function")return;
    v39Requested=true;
    const load=(src,w,h,store)=>{
      const img=new root.Image();img.decoding="async";
      img.onload=()=>{if((img.naturalWidth||img.width)===w &&
        (img.naturalHeight||img.height)===h)store(img);};
      img.onerror=()=>{};img.src=src;
    };
    load(V39_HEAVY_SRC,1280,768,img=>{heavyV39=img;});
    load(V39_UPPER_SRC,1920,512,img=>{uppercutV39=img;});
  }
  function v39TrianglePose(clip,progress,fighter){
    if(!fighter?.grounded)return null;
    const p=clamp(progress);
    if(clip==="heavy" && heavyV39){
      const stage=Math.max(0,Math.min(2,Math.floor(fighter.heavyChainStage||0)));
      const index=stage*4+Math.min(3,Math.floor(p*4));
      const frame={x:(index%4)*320,y:Math.floor(index/4)*256,
        w:320,h:256,ax:160,key:index};
      return {image:heavyV39,frame,index,clip,scale:.96,
        part:"triangle-heavy-v39",source:"triangle-heavy-v39",progress:p,frameCount:12};
    }
    if(clip==="heavyLauncher" && uppercutV39){
      const index=Math.min(11,Math.floor(p*12));
      const frame={x:(index%6)*320,y:Math.floor(index/6)*256,
        w:320,h:256,ax:160,key:index};
      return {image:uppercutV39,frame,index,clip,scale:.96,
        part:"triangle-launcher-v39",source:"triangle-launcher-v39",progress:p,frameCount:12};
    }
    return null;
  }
  // V28: 12-frame Launcher / Uppercut. Only the fourth Square attack
  // changes its visible pose; hit timing, physics and Triangle remain intact.
  const V28_UPPERCUT_SRC="characters/yusuke/yusuke_launcher_uppercut_12frames.png";
  let launcherV28=null,launcherRequestedV28=false;
  function loadV28Uppercut(){
    if(launcherRequestedV28 || typeof root.Image!=="function")return;
    launcherRequestedV28=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1024 &&
         (image.naturalHeight||image.height)===768)
         launcherV28=root.MugenYusukeArtV29?.prepare(image,"launcher-v28")||image;
    };
    image.onerror=()=>{}; // Missing art must retain the original uppercut.
    image.src=V28_UPPERCUT_SRC;
  }
  function v28UppercutPose(clip,progress,fighter){
    if(clip!=="upper" || !launcherV28 || !fighter?.grounded)return null;
    const index=Math.min(11,Math.floor(clamp(progress)*12));
    const frame={x:(index%4)*256,y:Math.floor(index/4)*256,
      w:256,h:248,ax:128,key:index};
    return {image:launcherV28,frame,index,clip,scale:Math.min(.91,MAX_RENDER_HEIGHT/248),
      part:"launcher-v28",source:"launcher-v28",progress,frameCount:12};
  }
  // V31: Triangle = Rising Launcher, one grounded 12-frame physical uppercut.
  // Previous heavy/Spirit Punch artwork remains as a texture-loading fallback.
  // R2+Square remains the independent metered Spirit Punch attack.
  const V31_TRIANGLE_LAUNCHER_SRC="characters/yusuke/yusuke_triangle_launcher_12frames.png";
  let triangleLauncherV31=null,triangleLauncherRequestedV31=false;
  function loadV31TriangleLauncher(){
    if(triangleLauncherRequestedV31 || typeof root.Image!=="function")return;
    triangleLauncherRequestedV31=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1024 &&
         (image.naturalHeight||image.height)===768)
        triangleLauncherV31=image;
    };
    image.onerror=()=>{}; // A missing texture must not stop combat.
    image.src=V31_TRIANGLE_LAUNCHER_SRC;
  }
  function v31TriangleLauncherPose(clip,progress,fighter){
    if(clip!=="heavyLauncher" || !fighter?.grounded || !triangleLauncherV31)return null;
    const p=clamp(progress);
    // Heavy active window (.085-.198 of .325s) overlaps frames 5-8:
    // anticipation, rising contact, finishing uppercut, then replant.
    const index=p<.24 ? Math.min(4,Math.floor(p/.24*5)) :
      p<.61 ? 5+Math.min(3,Math.floor((p-.24)/.37*4)) :
      9+Math.min(2,Math.floor((p-.61)/.39*3));
    const frame={x:(index%4)*256,y:Math.floor(index/4)*256,
      w:256,h:248,ax:128,key:index};
    return {image:triangleLauncherV31,frame,index,clip,
      scale:Math.min(.86,MAX_RENDER_HEIGHT/248),
      part:"triangle-launcher-v31",source:"triangle-launcher-v31",
      progress:p,frameCount:12};
  }
  // V30: Spirit Punch concentrates cyan-white energy around the fist.
  // V30 remains the metered R2+Square special, and a fallback if V31 is missing.
  // Neither move becomes a projectile or changes attack input timing.
  const V30_SPIRIT_PUNCH_SRC="characters/yusuke/yusuke_spirit_punch_16frames.png";
  const V30_FOOT_Y=Object.freeze([243,243,243,243,244,244,244,244,
    239,239,239,239,248,248,248,248]);
  let spiritPunchV30=null,spiritPunchRequestedV30=false;
  function loadV30SpiritPunch(){
    if(spiritPunchRequestedV30 || typeof root.Image!=="function")return;
    spiritPunchRequestedV30=true;
    const image=new root.Image();image.decoding="async";
    image.onload=()=>{
      if((image.naturalWidth||image.width)===1024 &&
         (image.naturalHeight||image.height)===1024)spiritPunchV30=image;
    };
    image.onerror=()=>{}; // Prior v26 heavy and reference attacks remain safe.
    image.src=V30_SPIRIT_PUNCH_SRC;
  }
  function v30SpiritPunchPose(clip,progress,fighter){
    // Charged Spirit Punch is exclusive to R2+Square, not a Triangle fallback.
    if(!spiritPunchV30 || !fighter?.grounded || clip!=="spiritPunch")return null;
    const p=clamp(progress);
    let index;
    if(clip==="heavy"){
      // Keep existing .085-.198 heavy hitbox synchronized with fist impact
      // without touching its damage, active window or frame duration.
      index=p<.16 ? Math.min(3,Math.floor(p/.16*4)) :
        p<.26 ? 4+Math.min(3,Math.floor((p-.16)/.10*4)) :
        p<.61 ? 8+Math.min(3,Math.floor((p-.26)/.35*4)) :
        12+Math.min(3,Math.floor((p-.61)/.39*4));
    }else{
      index=Math.min(15,Math.floor(p*16));
    }
    // Each footline is cropped separately so the planted feet never
    // jitter during charge, lunge or guard recovery. Scale stays uniform.
    const frame={x:(index%4)*256,y:Math.floor(index/4)*256,
      w:256,h:V30_FOOT_Y[index]+2,ax:128,key:index};
    return {image:spiritPunchV30,frame,index,clip,
      scale:Math.min(.87,MAX_RENDER_HEIGHT/250),
      part:"spirit-punch-v30",source:"spirit-punch-v30",
      progress,frameCount:16};
  }
  const WALK_IDLE_SRC = "characters/yusuke/yusuke-walk-idle-v16.png";
  const WALK_IDLE_BOUNDS = Object.freeze([[128,14,262,247],[128,8,262,247],[128,6,262,247],[128,1,265,247],[128,6,265,246],[129,12,263,246],[129,15,262,246],[129,17,262,246],[113,20,255,247],[126,19,255,242],[118,19,273,240],[101,23,264,240],[140,25,256,246],[137,21,257,243],[112,21,279,243],[122,23,257,246]]);
  const WALK_IDLE_FRAMES = Object.freeze(WALK_IDLE_BOUNDS.map((b,i)=>Object.freeze({
    x:(i%4)*CW+b[0],y:Math.floor(i/4)*CH+b[1],
    w:b[2]-b[0],h:b[3]-b[1],ax:192-b[0],key:i
  })));
  const IDLE_CYCLE = Object.freeze([0,1,2,3,4,5,6,7,6,5,4,3,2,1]);
  const WALK_CYCLE = Object.freeze([8,9,10,11,12,13,14,15]);
  const BACKWALK_CYCLE = Object.freeze([15,14,13,12,11,10,9,8]);
  let walkIdleImage = null;
  let walkIdleStatus = "unrequested";
  function loadWalkIdle(){
    if(walkIdleStatus !== "unrequested" || typeof root.Image !== "function") return;
    walkIdleStatus = "loading";
    const image = new root.Image();
    image.decoding = "async";
    image.onload = function(){
      if((image.naturalWidth||image.width) === WIDTH &&
         (image.naturalHeight||image.height) === HEIGHT){
        walkIdleImage = image;
        walkIdleStatus = "ready";
      }else{
        walkIdleStatus = "failed";
        root.console?.warn?.("Yusuke walk/idle atlas has incorrect dimensions; retaining original artwork");
      }
    };
    image.onerror = function(){
      walkIdleStatus = "failed";
      root.console?.warn?.("Yusuke walk/idle atlas could not load; retaining original artwork");
    };
    image.src = WALK_IDLE_SRC;
  }

  const V44_AIR_SRC="characters/yusuke/yusuke_air_combo_16frames.png";
  const V44_GUN_SRC="characters/yusuke/spirit-gun-sprites.png";
  const V45_GUN_SRC="characters/yusuke/yusuke_spirit_gun_v45_20frames.png";
  const V48_GUN_SRC="characters/yusuke/yusuke_spirit_gun_v48_20frames.png";
  const V48_SHOTGUN_SRC="characters/yusuke/yusuke_spirit_shotgun_v48_12frames.png";
  const V44_AIR_FALLBACK_SRC="characters/yusuke/yusuke-combat-expansion.png";
  const V44_AIR_CLIPS={airJab:[0,1,2,3,4,5],airCross:[6,7,8,9],airFinisher:[10,11,12,13,14,15]};
  const V44_GUN_FRAMES=[{"x":69,"y":42,"w":131,"h":193,"ax":65},{"x":315,"y":44,"w":133,"h":191,"ax":67},{"x":581,"y":44,"w":129,"h":191,"ax":65},{"x":822,"y":43,"w":143,"h":192,"ax":72},{"x":1061,"y":52,"w":153,"h":184,"ax":77},{"x":1289,"y":57,"w":164,"h":181,"ax":82},{"x":45,"y":293,"w":162,"h":181,"ax":80},{"x":280,"y":295,"w":163,"h":181,"ax":80},{"x":546,"y":296,"w":176,"h":180,"ax":81},{"x":780,"y":296,"w":181,"h":180,"ax":82},{"x":1012,"y":295,"w":182,"h":181,"ax":82},{"x":1249,"y":291,"w":182,"h":185,"ax":82},{"x":259,"y":769,"w":179,"h":174,"ax":100},{"x":497,"y":772,"w":163,"h":173,"ax":95},{"x":757,"y":778,"w":128,"h":182,"ax":68},{"x":1002,"y":775,"w":130,"h":188,"ax":68},{"x":1238,"y":776,"w":130,"h":188,"ax":69}];
  const V44_GUN_KEYS=[{"frame":0,"at":0},{"frame":1,"at":0.08},{"frame":2,"at":0.16},{"frame":3,"at":0.24},{"frame":4,"at":0.32},{"frame":5,"at":0.4},{"frame":7,"at":0.49},{"frame":9,"at":0.58},{"frame":11,"at":0.66},{"frame":12,"at":0.74},{"frame":13,"at":0.82},{"frame":14,"at":0.89},{"frame":15,"at":0.95},{"frame":16,"at":0.985}];
  const V44_AIR_FALLBACK_FRAMES=[{"x":105,"y":46,"w":173,"h":193,"ax":85},{"x":474,"y":50,"w":204,"h":189,"ax":78},{"x":880,"y":83,"w":159,"h":156,"ax":80},{"x":1263,"y":32,"w":162,"h":207,"ax":83},{"x":84,"y":331,"w":215,"h":164,"ax":129},{"x":453,"y":345,"w":245,"h":150,"ax":125},{"x":903,"y":288,"w":113,"h":207,"ax":55},{"x":1233,"y":331,"w":222,"h":164,"ax":80},{"x":93,"y":557,"w":197,"h":194,"ax":98},{"x":475,"y":548,"w":202,"h":203,"ax":101},{"x":888,"y":593,"w":143,"h":158,"ax":70},{"x":1225,"y":552,"w":238,"h":199,"ax":79}];
  const V44_AIR_FALLBACK_CLIPS={airJab:[6,0,1,6],airCross:[6,0,1,6],airFinisher:[6,7,7,6]};
  let v44Air=null,v44Gun=null,v45Gun=null,v48Gun=null,v48Shotgun=null,v44AirFallback=null,v44Requested=false;
  function loadV44(){
    if(v44Requested||typeof root.Image!=="function")return;
    v44Requested=true;
    const load=(src,w,h,set)=>{const img=new root.Image();img.decoding="async";
      img.onload=()=>{if((img.naturalWidth||img.width)===w&&(img.naturalHeight||img.height)===h)set(img);};
      img.onerror=()=>{};img.src=src;};
    load(V44_AIR_SRC,1024,1024,img=>{v44Air=img;});
    load(V44_GUN_SRC,1536,1024,img=>{v44Gun=img;});
    load(V45_GUN_SRC,1280,1024,img=>{v45Gun=img;});
    load(V48_GUN_SRC,1600,1024,img=>{v48Gun=img;});
    load(V48_SHOTGUN_SRC,1280,768,img=>{v48Shotgun=img;});
    load(V44_AIR_FALLBACK_SRC,1536,768,img=>{v44AirFallback=img;});
  }
  function v44Pose(clip,p,fighter){
    if(clip==="gun"&&v48Gun){
      const keys=[0,.05,.10,.15,.20,.25,.31,.37,.43,.49,.55,.60,.65,.70,.75,.80,.85,.90,.95,.985];
      let index=0;for(let k=0;k<keys.length;k++)if(p>=keys[k])index=k;
      return {image:v48Gun,frame:{x:index%5*320,y:Math.floor(index/5)*256,w:320,h:256,ax:160,key:index},index,clip,scale:.90,source:"spirit-gun-v48",part:"spirit-gun-v48",progress:p,frameCount:20};
    }
    if(clip==="shotgun"&&v48Shotgun){
      const keys=[0,.06,.12,.17,.26,.34,.43,.55,.72,.80,.90,.96];
      let index=0;for(let k=0;k<keys.length;k++)if(p>=keys[k])index=k;
      return {image:v48Shotgun,frame:{x:index%4*320,y:Math.floor(index/4)*256,w:320,h:256,ax:160,key:index},index,clip,scale:.90,source:"spirit-shotgun-v48",part:"spirit-shotgun-v48",progress:p,frameCount:12};
    }
    if(clip==="gun"&&v45Gun){
      const keys=[0,.045,.09,.14,.20,.26,.32,.38,.43,.48,.53,.58,.62,.66,.70,.75,.80,.86,.92,.97];
      let index=0;for(let k=0;k<keys.length;k++)if(p>=keys[k])index=k;
      return {image:v45Gun,frame:{x:index%5*256,y:Math.floor(index/5)*256,w:256,h:256,ax:128,key:index},index,clip,scale:.86,source:"spirit-gun-v45",part:"spirit-gun-v45",progress:p,frameCount:20};
    }
    if(clip==="gun"&&v44Gun){
      let i=0;for(const key of V44_GUN_KEYS)if(key.at<=p)i=key.frame;
      return {image:v44Gun,frame:V44_GUN_FRAMES[i],index:i,clip,scale:1.02,
        source:"spirit-gun-v44",part:"spirit-gun-v44",progress:p,frameCount:17};
    }
    const seq=V44_AIR_CLIPS[clip];
    if(!seq)return null;
    if(v44Air){
      const timing=clip==="airJab"?[0,.10,.22,.30,.43,.57]:clip==="airCross"?[0,.20,.37,.60]:[0,.12,.30,.44,.68,.86];
      let slot=0;for(let k=0;k<timing.length;k++)if(p>=timing[k])slot=k;
      const index=seq[slot];
      return {image:v44Air,frame:{x:index%4*256,y:Math.floor(index/4)*256,
        w:256,h:256,ax:128,key:index},index,clip,scale:.86,
        source:"air-combo-v44",part:"air-combo-v44",progress:p,frameCount:16};
    }
    if(v44AirFallback){
      const index=frameAt(V44_AIR_FALLBACK_CLIPS[clip],p);
      return {image:v44AirFallback,frame:V44_AIR_FALLBACK_FRAMES[index],
        index,clip,scale:1.02,source:"air-combo-fallback-v44",part:"air-combo-fallback-v44",progress:p,frameCount:12};
    }
    return v19JumpPose(fighter.vy<0?"jumpRise":"jumpFall",fighter.stateTime,fighter.vy);
  }

  const attackClips=Object.freeze({
    airJab:Object.freeze([8,1,2,8]),
    airCross:Object.freeze([8,5,6,8]),
    airFinisher:Object.freeze([8,12,13,8]),
    light:Object.freeze([0,1,2,3]),
    cross:Object.freeze([4,5,6,7]),
    body:Object.freeze([8,9,10,11]),
    upper:Object.freeze([12,13,14,15]),
    heavy:Object.freeze([1,7,12,14,15]),
    heavyLauncher:Object.freeze([1,8,12,14,15]),
    spiritPunch:Object.freeze([1,7,12,14,15]),
    powerKick:Object.freeze([4,7,12,14,15]),
    gun:Object.freeze([0,9,11,15]),
    shotgun:Object.freeze([0,10,13,15]),
    flashRush:Object.freeze([1,2,5,9,11,14,15]),
    risingBreaker:Object.freeze([1,8,12,14,15]),
    skyPursuit:Object.freeze([8,9,11,13,14,15]),
    spiritCyclone:Object.freeze([7,12,13,14,15]),
    spiritVoid:Object.freeze([8,9,10,13,14,15]),
    meteorFinish:Object.freeze([12,13,14,15]),
    rapidBarrage:Object.freeze([1,2,5,9,10,11,13,14,15]),
    spiritWave:Object.freeze([0,9,11,14,15])
  });
  const movementClips=Object.freeze({
    idle:Object.freeze([0,15]),
    forward:Object.freeze([0,1,4,6]),
    retreat:Object.freeze([6,4,1,0]),
    rush:Object.freeze([1,4,13]),
    backdash:Object.freeze([6,4,0]),
    jumpRise:Object.freeze([8,12]),
    jumpFall:Object.freeze([12,8]),
    crouch:Object.freeze([4]),
    guard:Object.freeze([0,3]),
    stagger:Object.freeze([8,15]),
    knockback:Object.freeze([8,12]),
    // Upward launch needs a valid fallback even before the authored reaction is selected.
    upward:Object.freeze([8,12]),
    knockdown:Object.freeze([12]),
    charge:Object.freeze([8,9]),
    recovery:Object.freeze([15,0])
  });
  function build(image){
    if(!image || (image.naturalWidth||image.width)!==WIDTH ||
      (image.naturalHeight||image.height)!==HEIGHT)return null;
    loadWalkIdle();
    // V17 is requested lazily on first rendered pose to preserve V16 boot behavior.
    // Match the navy-pants walking and punch atlases without editing the
    // user's original 16-pose PNG. The recolored canvas is cached once.
    const normalized=root.MugenLegacyYusukeV27?.prepare(image)||image;
    return Object.freeze({image:normalized,frames:FRAMES,scale:1,source:"user-reference",
      frameCount:16,width:WIDTH,height:HEIGHT,maximumHeight:MAX_RENDER_HEIGHT});
  }
  function frameAt(seq,p){
    return seq[Math.min(seq.length-1,Math.floor(clamp(p)*seq.length))];
  }
  function pose(fighter,atlas,attackDuration){
    if(!fighter||!atlas?.image)return null;
    const attack=fighter.currentAttack?.()||null;
    const t=Math.max(0,Number(fighter.stateTime)||0);
    const state=String(fighter.state||"idle");
    const face=fighter.facing<0?-1:1;
    const relative=(Number(fighter.vx)||0)*face;
    const inAir=!fighter.grounded || state==="jump";
    let clip="idle",index=0,progress=0;
    if(attack){
      clip=attack;
      const seq=attackClips[attack]||attackClips.light;
      // Use the existing attack timing and hitbox windows; only poses change.
      const duration=Math.max(.07,Number(attackDuration)||
        Number(fighter.attackDuration)||Number(fighter._attackDuration)||0.33);
      const p=clamp(t/duration);
      progress=p;
      index=frameAt(seq,p);
    }else if(state==="hit" || (fighter.hitstun||0)>0){
      clip=fighter._upwardLaunch?"upward":
        ["knockback","knockdown"].includes(fighter.hitReaction)
        ?fighter.hitReaction:"stagger";
      const seq=movementClips[clip];
      if(clip==="knockback" && fighter._spiritPunchLaunch){
        // A single clear recoil -> airborne flight -> grounded recovery;
        // never alternate two unrelated cels while being launched backwards.
        progress=clamp(t/.82);
        index=t<.105?seq[0]:!fighter.grounded?seq[1]:15;
      }else{
        progress=(t*12)%1;index=seq[Math.floor(t*12)%seq.length];
      }
    }else if(state==="knockdown" || state==="down"){
      clip="knockdown";index=12;
    }else if(state==="super"){
      clip="super";progress=clamp(fighter._superPose49||0);index=0;
    }else if(state==="charge"){
      clip="charge";index=t>.25?9:8;
    }else if(state==="block"){
      clip=fighter._crouchVisual?"crouch":"guard";
      index=clip==="guard"?movementClips.guard[Math.floor(t*5)%2]:4;
    }else if(state==="crouch" || state==="crouchWalk"){
      clip=state;index=4;
    }else if(inAir){
      clip=Number(fighter.vy)<0?"jumpRise":"jumpFall";
      index=movementClips[clip][Math.floor(t*10)%2];
    }else if((fighter.dashTimer||0)>0 || state==="dash"){
      clip=relative<0?"backdash":"rush";
      const seq=movementClips[clip];
      index=seq[Math.floor(t*15)%seq.length];
    }else if((state==="walk" || state==="run") && Math.abs(relative)>18){
      clip=relative<0?"retreat":state==="run"?"sprint":"forward";
      // The high-speed sprint clip is selected from V17 art, not legacy keys.
      const seq=movementClips[clip]||movementClips.forward;
      index=seq[Math.floor(t*11)%seq.length];
    }else if((fighter.turnTimer||0)>0 && Math.abs(relative)<18){
      clip="turn";index=0;
    }else if(state==="idle"&&t<.17 &&
      ["jumpRise","jumpFall","landing"].includes(fighter._exactPreviousClip)){
      // State changes from jump to idle on ground contact. Show impact/recovery
      // without touching movement timing, controller input, or collision physics.
      clip="landing";index=0;
    }else if(state==="idle"&&t<.17 &&
      ["guard","guardRecover"].includes(fighter._exactPreviousClip)){
      clip="guardRecover";index=0;
    }else if(state==="idle"&&t<.13 &&
      ["knockback","stagger","knockdown"].includes(fighter._exactPreviousClip)){
      clip="recovery";index=15;
    }else{
      clip="idle";index=0;
    }
    const priorClip=fighter._exactPreviousClip;
    const previousAttack=Boolean(attackClips[priorClip])||priorClip==="attackRecover";
    // The authored attack sheets end in guarded stances. Keep the final
    // sprite for a few simulation ticks before returning to idle; otherwise
    // the outfit/limbs snap to an unrelated atlas in a single frame.
    if(!attack && state==="idle" && t<.075 && previousAttack &&
       fighter._exactLastAttackPose){
      fighter._exactPreviousClip="attackRecover";
      return {...fighter._exactLastAttackPose,clip:"attackRecover"};
    }
    fighter._exactPreviousClip=clip;
    // Dedicated V37 hit, airborne recoil and get-up sprites replace the
    // old two-frame fallback on BOTH player and CPU damage reactions.
    if(["stagger","knockback","knockdown","upward","recovery"].includes(clip)){
      const authored=root.MugenYusukeReactionV37?.pose(fighter,clip);
      if(authored)return authored;
    }
    // Never overlay a second fighter. Select ONE texture for this frame only.
    loadV17Movement();
    if(clip==="rush")loadV24Dash();
    if(clip==="forward"){loadV33Walk();loadV22Walk();if(!walkV33&&!walkV22)loadV21Walk();}
    if(clip==="crouch" || clip==="crouchWalk")loadV18Crouch();
    if(clip==="jumpRise" || clip==="jumpFall" || clip==="landing")loadV19Jump();
    if(clip==="guard" || clip==="guardRecover")loadV23Guard();
    if(clip==="backdash" && (fighter?.dashDuration||0)>0)loadV24Dodge();
    if(fighter.grounded && (clip==="upper" || Object.prototype.hasOwnProperty.call(V32_ROWS,clip)))
      loadV32Combo();
    if(fighter.grounded && Object.prototype.hasOwnProperty.call(V25_ATTACK_ROWS,clip))
      loadV25LightCombo();
    if((clip==="heavy" || clip==="heavyLauncher") && fighter.grounded)
      loadV39Triangle();
    if(clip==="heavy" && fighter.grounded)loadV26Heavy();
    if(clip==="heavyLauncher" && fighter.grounded)loadV31TriangleLauncher();
    if((clip==="heavy" || clip==="spiritPunch") && fighter.grounded)
      loadV30SpiritPunch();
    if(clip==="upper" && fighter.grounded)loadV28Uppercut();
    if(clip==="gun"||clip==="shotgun"||V44_AIR_CLIPS[clip])loadV44();
    const extended=root.MugenMoves49?.pose(fighter, fighter._pursuitPose49>0&&clip==="jumpRise"?"pursuit":clip, fighter._pursuitPose49>0&&clip==="jumpRise"?1-fighter._pursuitPose49/.42:progress);
    if(extended){if(attack)fighter._exactLastAttackPose=extended;return extended;}
    if(!attack&&fighter.state!=="hit"&&fighter.state!=="super"){const locomotion=root.MugenMotion50?.pose(fighter,clip,t);if(locomotion)return locomotion;}
    const expanded=root.MugenUserCombatV46?.pose(fighter,clip,progress)||v44Pose(clip,progress,fighter)||v39TrianglePose(clip,progress,fighter)||
      v32SquarePose(clip,progress,fighter)||
      v31TriangleLauncherPose(clip,progress,fighter)||
      v30SpiritPunchPose(clip,progress,fighter)||
      v28UppercutPose(clip,progress,fighter)||
      v26HeavyPose(clip,progress,fighter)||
      v25LightComboPose(clip,progress,fighter)||
      v24DodgePose(clip,fighter)||
      v23GuardPose(clip,t,fighter)||
      v19JumpPose(clip,t,Number(fighter.vy)||0)||
      v18CrouchPose(clip,t,fighter)||v17Pose(clip,relative,t,fighter);
    if(expanded){
      if(attack)fighter._exactLastAttackPose=expanded;
      return expanded;
    }
    if(walkIdleImage && (clip==="idle" || clip==="forward" || clip==="retreat")){
      const seq=clip==="idle"?IDLE_CYCLE:clip==="retreat"?BACKWALK_CYCLE:WALK_CYCLE;
      const rate=clip==="idle"?12:13;
      const movementIndex=seq[Math.floor(t*rate)%seq.length];
      const frame=WALK_IDLE_FRAMES[movementIndex];
      const scale=Math.min(.88,MAX_RENDER_HEIGHT/frame.h);
      return {image:walkIdleImage,frame,index:movementIndex,clip,scale,
        part:"walk-idle",source:"walk-idle-v16",progress:0,frameCount:16};
    }
    const frame=atlas.frames[index];
    // The old fallback's character fills more of each crop than the new
    // navy sheets. Keep its visible body near 190px, not 208px, so hit
    // reactions and specials do not suddenly make Yusuke a giant.
    const scale=Math.min(.88,190/frame.h);
    return {image:atlas.image,frame,index,clip,scale,part:"exact",source:"user-reference",
      progress,frameCount:atlas.frameCount};
  }
  function draw(fighter,ctx,time,alpha,atlas,attackDuration){
    const selected=pose(fighter,atlas,attackDuration);
    if(!selected||!ctx?.drawImage)return false;
    const {image,frame,scale,clip,progress}=selected;
    const identity=root.MugenIdentity51?.lock(selected,fighter);
    // All drawing and alpha measurement must use THE SAME cleaned, canonical
    // pixels. Previously dimensions were measured on a raw texture while
    // the player was rendered from a different recolored alpha mask.
    const userArt=selected.source?.startsWith("user-combat-v46-");
    const movement50=selected.source==="movement-v50";
    const art=identity?identity.image:userArt||movement50?image:root.MugenYusukeArtV29?.prepare(image,selected.source)||image;
    const canonical=identity?identity.image:userArt||movement50?image:root.MugenYusukePaletteV30?.prepare(art)||art;
    const director=root.MugenYusukeAnimationV28;
    const measured=identity||movement50?null:director?.resolve(canonical===image?selected:
      {...selected,image:canonical});
    const continuity=director?.stabilize?.(fighter,selected,measured,time)
      ||measured;
    const renderScale=identity?identity.scale:userArt?scale:continuity?.measured?continuity.scale:scale;
    const face=(selected.renderFacing??fighter.facing)<0?-1:1;
    const t=Math.max(0,Number(fighter.stateTime)||0);
    const fwd=(Number(fighter.vx)||0)*face;
    const idle=(clip==="idle");
    // Tiny single-body pivots are applied continuously with the render tick.
    // Do NOT crossfade two full sprites; that makes giant overlapping ghosts.
    const lunge=userArt?0:attackClips[clip]?
      Math.sin(Math.PI*progress)*Math.min(6,Math.max(0,20*progress)):0;
    // V21 cels already contain the head/hip rise of a planted heel-toe gait.
    // Do not add a second synthetic bob that makes the feet skate.
    const bob=identity||movement50?0:["movement-v21","movement-v22","movement-v22-generated","movement-v33"].includes(selected.source)?0:idle?
      Math.sin((time||0)*.005)*.7:clip==="forward"||clip==="retreat"?
      Math.sin(t*15)*1.15:0;
    const tilt=clip==="knockback" ? -.09 :
      clip==="stagger" ? -.04 :
      clip==="rush" && selected.source!=="movement-v24" ? .028 :
      clip==="backdash" ? -.035:0;
    // The fixed 60Hz simulation stores prevX/prevY each update, while the
    // canvas may paint between ticks. Interpolating the *one* sprite here
    // stops 120Hz displays showing doubled/stuttering movement positions.
    // Damage, physics, collision and R1 travel are never interpolated.
    const blend=Number.isFinite(alpha)?clamp(alpha,0,1):1;
    const worldX=Number(fighter.x)||0,worldY=Number(fighter.y)||0;
    const beforeX=Number.isFinite(fighter.prevX)?fighter.prevX:worldX;
    const beforeY=Number.isFinite(fighter.prevY)?fighter.prevY:worldY;
    const dx=beforeX+(worldX-beforeX)*blend+face*lunge+
      face*(userArt?0:continuity?.horizontalOffset||0);
    // Every V17 cel has a 12px transparent gutter below its foot pivot.
    // Offset once at draw time rather than shifting world physics / hitboxes.
    const legacyOffset=selected.source==="movement-v17"?12*scale:
      ["movement-v21","movement-v22","movement-v22-generated","movement-v33"].includes(selected.source)?8*scale:0;
    const dy=beforeY+(worldY-beforeY)*blend+bob+
      (identity?0:movement50?selected.footOffset:userArt?0:continuity?.measured?continuity.footOffset:legacyOffset);
    fighter._arcadeVisualAnchor47=null;
    if(clip==="gun"&&selected.source==="spirit-gun-v48"&&selected.index>=4&&selected.index<=15){
      const shifts=[-4,-2,0,0,1,1,0,0,-1,-4,-6,-2];
      fighter._arcadeVisualAnchor47={clip,x:dx+face*(102+shifts[selected.index-4])*renderScale,y:dy-175*renderScale};
    }
    if(clip==="super"&&selected.source==="moveset-v49"&&selected.index>=2){fighter._arcadeVisualAnchor47={clip,x:dx+face*102*renderScale,y:dy-175*renderScale};}
    if(clip==="airGun"&&selected.source==="moveset-v49"&&selected.index>=2&&selected.index<=5){fighter._arcadeVisualAnchor47={clip,x:dx+face*96*renderScale,y:dy-140*renderScale};}
    if(clip==="shotgun"&&selected.source==="spirit-shotgun-v48"&&selected.index>=5&&selected.index<=8){
      fighter._arcadeVisualAnchor47={clip,x:dx+face*94*renderScale,y:dy-166*renderScale};
    }
    if(clip==="gun" && selected.source==="spirit-gun-v45" && selected.index>=3 && selected.index<=15){
      // Cosmetic only. Existing spell origin, reach and input are untouched.
      const tips=[[74,-158],[80,-153],[86,-153],[87,-152],[88,-153],[86,-152],[82,-152],[83,-152],[82,-153],[82,-153],[82,-153],[64,-147],[69,-146]];
      const [handX,handY]=tips[selected.index-3];
      fighter._arcadeVisualAnchor47={clip,x:dx+face*handX*renderScale,y:dy+handY*renderScale};
    }
    if(identity?.tip&&fighter._arcadeVisualAnchor47&&["gun","airGun","shotgun","super"].includes(clip)){
      fighter._arcadeVisualAnchor47={clip,x:dx+face*identity.tip[0]*renderScale,y:dy+identity.tip[1]*renderScale};
    }
    ctx.save();
    ctx.translate(dx,dy);
    ctx.scale(face,1);
    if(tilt)ctx.rotate(tilt);
    // Every atlas is pixel art. Smooth scaling blurred the legacy fallback
    // precisely when transitioning into a newer crisp punch cel.
    ctx.imageSmoothingEnabled=false;
    if("imageSmoothingQuality" in ctx && ctx.imageSmoothingEnabled)ctx.imageSmoothingQuality="high";
    // This is the ONLY full-body draw. No double sprite, tint overlay or
    // blurred in-between: every costume pixel is from the locked idle palette.
    const bodyFrame=identity?.frame||frame;
    const altered=fighter._mazoku49>0?root.MugenMoves49?.demonCel(canonical,bodyFrame):null;
    ctx.drawImage(altered||canonical,altered?0:bodyFrame.x,altered?0:bodyFrame.y,bodyFrame.w,bodyFrame.h,
      -bodyFrame.ax*renderScale,-bodyFrame.h*renderScale,
      bodyFrame.w*renderScale,bodyFrame.h*renderScale);
    ctx.restore();
    return true;
  }
  function preloadForMatch(){
    if(typeof root.Image!=="function")return Promise.resolve([]);
    // Request the real authored assets *before* any button can start combat.
    // Previously the first Square/Triangle/R1 tap could begin with fallback
    // art and then morph into a newly loaded sheet in the SAME move.
    loadV44();
    loadV17Movement();
    loadV33Walk();
    loadV22Walk();
    loadV24Dash();
    loadV25LightCombo();
    loadV32Combo();
    loadV26Heavy();
    loadV39Triangle();
    loadV28Uppercut();
    loadV30SpiritPunch();
    loadV31TriangleLauncher();
    loadV18Crouch();
    loadV19Jump();
    loadV23Guard();
    const reactionsReady=root.MugenYusukeReactionV37?.preload()||
      Promise.resolve(false);
    const essential=[
      V17_IDLE_SRC,V17_BACK_TURN_SRC,V17_WALK_SRC,V17_RUN_DASH_SRC,
      V33_WALK_SRC,V22_WALK_SRC,V24_DASH_SRC,V25_LIGHT_COMBO_SRC,V26_HEAVY_SRC,
      V28_UPPERCUT_SRC,V39_HEAVY_SRC,V39_UPPER_SRC,V30_SPIRIT_PUNCH_SRC,V31_TRIANGLE_LAUNCHER_SRC,
      V32_COMBO_SRC,V32_UPPER_SRC,V34_MASTER_SRC,
      V35_MASTER_SRC,V36_MASTER_SRC,
      V18_CROUCH_SRC,V19_JUMP_SRC,V23_GUARD_SRC,
      V24_DODGE_SRC,V44_GUN_SRC,V44_AIR_FALLBACK_SRC,V44_AIR_SRC,V45_GUN_SRC,V48_GUN_SRC,V48_SHOTGUN_SRC
    ];
    return Promise.all(essential.map(src=>new Promise(resolve=>{
      const image=new root.Image();
      let finished=false;
      const finish=ok=>{
        if(finished)return;
        finished=true;
        if(timeout)root.clearTimeout(timeout);
        resolve({src,ok,image:ok?image:null});
      };
      const timeout=typeof root.setTimeout==="function"?
        root.setTimeout(()=>finish(false),4500):null;
      image.onload=()=>finish(true);
      image.onerror=()=>finish(false);
      image.src=src;
    }))).then(assets=>{
      // The primary asset loaders perform extra Canvas processing, so their
      // Image.onload can finish after the duplicate preload's onload. Publish
      // the fetched, fully decoded images to each clip before declaring the
      // fighter ready. Otherwise Square can start on a legacy fallback and
      // switch art halfway through the same combo.
      const bySrc=new Map(assets.filter(x=>x.ok&&x.image)
        .map(x=>[x.src,x.image]));
      const direct=src=>bySrc.get(src)||null;
      const cleaned=(src,kind)=>{
        const image=direct(src);
        return image?(root.MugenYusukeArtV29?.prepare(image,kind)||image):null;
      };
      idleV17 ||= direct(V17_IDLE_SRC);
      backTurnV17 ||= direct(V17_BACK_TURN_SRC);
      walkV17 ||= direct(V17_WALK_SRC);
      walkV33 ||= direct(V33_WALK_SRC);
      walkV22 ||= direct(V22_WALK_SRC);
      runDashV17 ||= direct(V17_RUN_DASH_SRC);
      if(runDashV17 && !runOnlyV20)splitRunDashV20(runDashV17);
      dashV24 ||= cleaned(V24_DASH_SRC,"movement-v24");
      v32Light ||= direct(V32_COMBO_SRC);
      v32Upper ||= direct(V32_UPPER_SRC);
      v34Master ||= direct(V34_MASTER_SRC);
      v35Master ||= direct(V35_MASTER_SRC);
      v36Master ||= direct(V36_MASTER_SRC);
      lightComboV25 ||= cleaned(V25_LIGHT_COMBO_SRC,"light-combo-v25");
      heavyV26 ||= cleaned(V26_HEAVY_SRC,"heavy-triangle-v26");
      heavyV39 ||= direct(V39_HEAVY_SRC);
      uppercutV39 ||= direct(V39_UPPER_SRC);
      launcherV28 ||= cleaned(V28_UPPERCUT_SRC,"launcher-v28");
      spiritPunchV30 ||= direct(V30_SPIRIT_PUNCH_SRC);
      triangleLauncherV31 ||= direct(V31_TRIANGLE_LAUNCHER_SRC);
      guardV23 ||= cleaned(V23_GUARD_SRC,"guard-v23");
      jumpV19 ||= direct(V19_JUMP_SRC);
      dodgeV24 ||= cleaned(V24_DODGE_SRC,"dodge-v24");
      const v44Valid=(src,w,h)=>{const im=direct(src);return im&&(im.naturalWidth||im.width)===w&&(im.naturalHeight||im.height)===h?im:null;};
      v44Gun ||= v44Valid(V44_GUN_SRC,1536,1024);
      v45Gun ||= v44Valid(V45_GUN_SRC,1280,1024);
      v48Gun ||= v44Valid(V48_GUN_SRC,1600,1024);
      v48Shotgun ||= v44Valid(V48_SHOTGUN_SRC,1280,768);
      v44Air ||= v44Valid(V44_AIR_SRC,1024,1024);
      v44AirFallback ||= v44Valid(V44_AIR_FALLBACK_SRC,1536,768);
      // All 13 textures are now chosen and stable before user input starts.
      const idle=idleV17;
      root.MugenYusukePaletteV30?.setReference(idle);
      // Prepare the color-matched *cleaned* atlas before gameplay, rather
      // than doing a multi-megapixel palette conversion at the first punch.
      const images=[
        [idleV17,"movement-v17"],[walkV17,"movement-v17"],
        [walkV33,"movement-v33"],[walkV22,"movement-v22"],
        [backTurnV17,"movement-v17"],[runDashV17,"movement-v17"],
        [runOnlyV20,"movement-v17"],[dashOnlyV20,"movement-v17"],
        [dashV24,"movement-v24"],[lightComboV25,"light-combo-v25"],
        [v32Light,"square-combo-v32"],[v32Upper,"square-combo-v32"],
        [v34Master,"square-combo-v34"],[v35Master,"square-combo-v35"],
        [v36Master,"square-combo-v36"],
        [heavyV26,"heavy-triangle-v26"],
        [heavyV39,"triangle-heavy-v39"],[uppercutV39,"triangle-launcher-v39"],
        [launcherV28,"launcher-v28"],
        [guardV23,"guard-v23"],[jumpV19,"movement-v19"],
        [dodgeV24,"dodge-v24"],[v44Gun,"spirit-gun-v44"],
        [v44Air,"air-combo-v44"],[v44AirFallback,"air-combo-fallback-v44"],[v45Gun,"spirit-gun-v45"],[v48Gun,"spirit-gun-v48"],[v48Shotgun,"spirit-shotgun-v48"]
      ];
      for(const [img,source] of images)if(img){
        const clean=root.MugenYusukeArtV29?.prepare(img,source)||img;
        root.MugenYusukePaletteV30?.prepare(clean);
      }
      // Don't start the match while hit reaction frames are still loading,
      // or the first confirmed punch can flash the original green-pants art.
      return reactionsReady.then(()=>{
        root.MugenYusukeReactionV37?.primePalette();
        return assets;
      });
    });
  }
  root.MugenExactYusuke=Object.freeze({
    build,pose,draw,frames:FRAMES,walkIdleFrames:WALK_IDLE_FRAMES,
    walkIdleSource:WALK_IDLE_SRC,walkIdleStatus:()=>walkIdleStatus,
    attackClips,movementClips,preloadForMatch,
    sourceSize:Object.freeze([WIDTH,HEIGHT]),maximumHeight:MAX_RENDER_HEIGHT
  });
})(typeof window==="undefined"?globalThis:window);
