'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSnapshot } from 'valtio';

import config from '../config/config';
import state from '../store';
import { download } from '../assets';
import { downloadCanvasToImage, reader } from '../config/helpers';
import { EditorTabs, FilterTabs, DecalTypes } from '../config/constants';
import { fadeAnimation, slideAnimation } from '../config/motion';
import { ColorPicker, CustomButton, FilePicker, Tab, AIPicker } from '../components';
import OrderDialog from '../components/OrderDialog';

const Customizer = () => {
  const snap = useSnapshot(state);

  const [file, setFile] = useState<string>('');

  const [prompt, setPrompt] = useState<string>('');
  const [generatingImg, setGeneratingImg] = useState<boolean>(false);

  const [activeEditorTab, setActiveEditorTab] = useState<"colorpicker" | "filepicker" | "aipicker" | "">("");
  const [activeFilterTab, setActiveFilterTab] = useState<Record<'logoShirt' | 'stylishShirt' | 'editmode', boolean>>({
    logoShirt: true,
    stylishShirt: false,
    editmode: false,
  });

  // show tab content depending on the activeTab
  const generateTabContent = () => {
    switch (activeEditorTab) {
      case "colorpicker":
        return <ColorPicker />
      case "filepicker":
        return <FilePicker
          file={file}
          setFile={setFile}
          readFile={readFile}
        />
      case "aipicker":
        return <AIPicker
          prompt={prompt}
          setPrompt={setPrompt}
          generatingImg={generatingImg}
          handleSubmit={handleSubmit}
        />
      default:
        return null;
    }
  }

  const handleSubmit = async (type: 'logo' | 'full') => {
    if (!prompt) return alert("Please enter a prompt");

    try {
      setGeneratingImg(true);

      const response = await fetch('/api/v1/dalle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt,
        })
      })

      const data = await response.json();

      handleDecals(type, `data:image/png;base64,${data.photo}`)
    } catch (error) {
      alert(error)
    } finally {
      setGeneratingImg(false);
      setActiveEditorTab("");
    }
  }

  const handleDecals = (type: 'logo' | 'full', result: string) => {
    const decalType = DecalTypes[type];

    (state as any)[decalType.stateProperty] = result;

    if (!activeFilterTab[decalType.filterTab as 'logoShirt' | 'stylishShirt']) {
      handleActiveFilterTab(decalType.filterTab as 'logoShirt' | 'stylishShirt')
    }
  }

  const handleActiveFilterTab = (tabName: 'logoShirt' | 'stylishShirt' | 'editmode') => {
    switch (tabName) {
      case "logoShirt":
        state.isLogoTexture = !activeFilterTab[tabName];
        break;
      case "stylishShirt":
        state.isFullTexture = !activeFilterTab[tabName];
        break;
      case "editmode":
        state.editmode = !activeFilterTab[tabName];
        break;
      default:
        state.isLogoTexture = true;
        state.isFullTexture = false;
        state.editmode = false;
        break;
    }

    // after setting the state, activeFilterTab is updated

    setActiveFilterTab((prevState) => {
      return {
        ...prevState,
        [tabName]: !prevState[tabName]
      }
    })
  }

  const readFile = (type: 'logo' | 'full') => {
    reader(file)
      .then((result) => {
        handleDecals(type, result);
        setActiveEditorTab("");
      })
  }

  return (
    <AnimatePresence>
      {!snap.intro && (
        <>
          <motion.div
            key="custom"
            className="absolute top-0 left-2 z-10"
            {...slideAnimation('left')}
          >
            <div className="flex items-center min-h-screen">
              <div className="editortabs-container tabs">
                {EditorTabs.map((tab) => (
                  <Tab
                    key={tab.name}
                    tab={tab}
                    isFilterTab={false}
                    isActiveTab={false}
                    handleClick={() => setActiveEditorTab(activeEditorTab ? "" : tab.name as "colorpicker" | "filepicker" | "aipicker")}
                  />
                ))}

                {generateTabContent()}
              </div>
            </div>
          </motion.div>

          <motion.div
            className="absolute z-10 top-5 right-5 flex items-center gap-2"
            {...fadeAnimation}
          >
            <CustomButton
              type="outline"
              title="Go Back"
              handleClick={() => state.intro = true}
              customStyles="w-fit px-4 py-2.5 font-bold text-sm"
            />
            <OrderDialog />
          </motion.div>

          <motion.div
            className='filtertabs-container'
            {...slideAnimation("up")}
          >
            {FilterTabs.map((tab) => (
              <Tab
                key={tab.name}
                tab={tab}
                isFilterTab
                isActiveTab={activeFilterTab[tab.name as 'logoShirt' | 'stylishShirt' | 'editmode']}
                handleClick={() => handleActiveFilterTab(tab.name as 'logoShirt' | 'stylishShirt' | 'editmode')}
              />
            ))}
          </motion.div>

        </>
      )}
    </AnimatePresence>
  )
}

export default Customizer