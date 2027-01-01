import { test } from 'node:test'
import assert from 'node:assert/strict'
import { captureFrame } from './dist/capture.mjs'

function fixture() {
  const video = { currentTime: 11, videoWidth: 1280, videoHeight: 720, readyState: 3, seeking: false,
    pause() { this.paused = true } }
  const canvas = {getContext: () => ({ drawImage(source,x,y) {
    assert.equal(source.paused,true)
    assert.equal(x,0)
    assert.equal(y,0)
    canvas.captured=source.currentTime
  } })}
  return {video,canvas}
}
test('full resolution; the stored frame does not follow the playhead',()=>{
  const {video,canvas}=fixture()
  assert.equal(captureFrame(video,canvas),11)
  assert.deepEqual([canvas.width,canvas.height],[1280,720])
  video.currentTime=1
  assert.equal(canvas.captured,11)
  assert.equal(captureFrame(video,canvas),1)
  assert.equal(canvas.captured,1)
})
test('rejects an unloaded frame, broken file, or a seek in progress',()=>{
  for(const patch of [{readyState:1},{error:{}},{seeking:true},{videoWidth:0}]) {
    const {video,canvas}=fixture()
    assert.throws(()=>captureFrame(Object.assign(video,patch),canvas),/Wait for a video frame/)
    assert.equal(canvas.captured,undefined)
  }
})
